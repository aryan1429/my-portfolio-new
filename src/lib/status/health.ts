import type { TechProject } from "@/data/types";
import { SLOW_MS, type ProbeResult } from "./types";

export type HealthState = "operational" | "degraded" | "down";

export const HEALTH_LABEL: Record<HealthState, string> = {
  operational: "Operational",
  degraded: "Degraded",
  down: "Down",
};

const RANK: Record<HealthState, number> = { operational: 0, degraded: 1, down: 2 };

export function healthRank(state: HealthState): number {
  return RANK[state];
}

export interface ProjectHealth {
  slug: string;
  state: HealthState;
  /** One honest line on why (shown as the panel row detail and in screen-reader text). */
  reason: string;
  /** Two-to-three word version of `reason` for tight spots (cards, ship log); null when operational. */
  short: string | null;
  /** Latency of the public build (the URL a visitor opens — usually CDN edge latency). */
  latencyMs: number;
  /** Probed backend (`warmUrl`): awake, cold-starting (timed out), failing (5xx / unreachable), or none. */
  backend: "awake" | "cold" | "failing" | null;
  /** Latency of the backend, when it has one and it answered. */
  backendLatencyMs: number | null;
  /** Data says part of the system is offline and cannot be probed (`declaredPartial`). Never measured. */
  declaredPartial: boolean;
  checkedAt: string;
}

/** A backend that answered at all (< 500) is awake, even if the probed path is a 404. */
function backendAwake(warm: ProbeResult): boolean {
  return warm.statusCode !== null && warm.statusCode < 500;
}

function failure(result: ProbeResult): string {
  if (result.error === "timeout") return "no response within 6 s";
  if (result.error === "network") return "unreachable";
  return `HTTP ${result.statusCode}`;
}

/**
 * Probe results → one measured state per project:
 * - public build failed → Down
 * - backend asleep / failing, or the build answered slowly → Degraded
 * - otherwise → Operational
 * `declaredPartial` is carried through as a separate, declared flag — it never changes the measured state.
 * Returns null when the project was not probed (no public service).
 */
/**
 * A sleeping free-tier backend (Render) answers 503 while it boots, or not at all before the probe
 * timeout. Both mean "cold-starting", not "down".
 */
function isColdStart(warm: ProbeResult): boolean {
  return warm.error === "timeout" || warm.statusCode === 503;
}

export function projectHealth(project: TechProject, results: readonly ProbeResult[]): ProjectHealth | null {
  const live = results.find((r) => r.slug === project.slug && r.kind === "live");
  if (!live) return null;
  const warm = results.find((r) => r.slug === project.slug && r.kind === "warm");
  const base = {
    slug: project.slug,
    latencyMs: live.latencyMs,
    backend: !warm ? null : backendAwake(warm) ? ("awake" as const) : isColdStart(warm) ? ("cold" as const) : ("failing" as const),
    backendLatencyMs: warm && backendAwake(warm) ? warm.latencyMs : null,
    declaredPartial: Boolean(project.declaredPartial),
    checkedAt: live.checkedAt,
  };

  if (!live.ok) {
    return { ...base, state: "down", reason: `Public build ${failure(live)}`, short: "Build unreachable" };
  }
  if (warm && !backendAwake(warm)) {
    const cold = isColdStart(warm);
    return {
      ...base,
      state: "degraded",
      reason: cold ? "Frontend up — free-tier API is cold-starting (~30-60 s)" : `Frontend up — API ${failure(warm)}`,
      short: cold ? "API cold-starting" : `API ${failure(warm)}`,
    };
  }
  if (live.latencyMs > SLOW_MS) {
    return { ...base, state: "degraded", reason: "Reachable, but responding slowly", short: "Slow response" };
  }
  return {
    ...base,
    state: "operational",
    reason: base.declaredPartial
      ? "Frontend responding — inference server offline (declared)"
      : warm
        ? "Frontend and API responding"
        : "Responding normally",
    short: null,
  };
}

/** Worst state across projects (null for an empty list). */
export function worstState(healths: readonly ProjectHealth[]): HealthState | null {
  let worst: HealthState | null = null;
  for (const h of healths) if (worst === null || RANK[h.state] > RANK[worst]) worst = h.state;
  return worst;
}

/** "just now" / "12 s ago" / "4 min ago" / "2 h ago" (SI-style spaced units; render in normal case). */
export function formatAgo(fromMs: number, nowMs: number): string {
  const s = Math.max(0, Math.round((nowMs - fromMs) / 1000));
  if (s < 5) return "just now";
  if (s < 60) return `${s} s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ago`;
  return `${Math.floor(m / 60)} h ago`;
}

/** "86 ms" / "1.24 s". */
export function formatLatency(ms: number): string {
  return ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(2)} s`;
}

/** One latency reading for display: the frontend ("UI") and, when probed, the backend ("API"). */
export interface LatencyPart {
  label: "UI" | "API";
  /** Formatted value, or a short word when the API did not answer ("cold", "down"). */
  value: string;
  /** False when the value is a word, not a measurement. */
  measured: boolean;
}

/**
 * What to show for latency. A frontend on a CDN always reads ~80 ms, so when a backend is probed its
 * number leads the story: "UI 80 ms · API 1.24 s". Without a backend: just the build's latency.
 */
export function latencyParts(health: ProjectHealth): LatencyPart[] {
  const ui: LatencyPart = { label: "UI", value: formatLatency(health.latencyMs), measured: true };
  if (health.backend === null) return [ui];
  if (health.backendLatencyMs !== null) {
    return [ui, { label: "API", value: formatLatency(health.backendLatencyMs), measured: true }];
  }
  return [ui, { label: "API", value: health.backend === "cold" ? "cold" : "down", measured: false }];
}

/** Plain-text latency line for titles and screen readers: "UI 80 ms, API 1.24 s". */
export function latencyText(health: ProjectHealth): string {
  return latencyParts(health)
    .map((p) => `${p.label} ${p.value}`)
    .join(", ");
}
