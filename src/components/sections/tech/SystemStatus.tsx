"use client";

import { Fragment, type ReactNode } from "react";
import { ArrowUpRight, RotateCw } from "lucide-react";
import { Reveal } from "@/components/motion";
import { HEALTH_TONE } from "@/components/status/tone";
import { techProjects } from "@/data/portfolio";
import type { TechProject } from "@/data/types";
import { cn } from "@/lib/cn";
import {
  formatAgo,
  HEALTH_LABEL,
  latencyParts,
  projectHealth,
  worstState,
  type HealthState,
  type ProjectHealth,
} from "@/lib/status/health";
import { refreshStatus, useNowSeconds, useStatusProbe, type StatusSnapshot } from "@/lib/status/store";
import { ARTIFACT_PROJECTS, PROBED_SLUGS } from "@/lib/status/targets";
import { STATUS_TTL_S } from "@/lib/status/types";

const PROBED = techProjects.filter((p) => PROBED_SLUGS.has(p.slug));
const ARTIFACT_SLUGS = new Set(ARTIFACT_PROJECTS.map((p) => p.slug));
/** No public build at all (neither a service nor a download). */
const UNLISTED = techProjects.filter((p) => !PROBED_SLUGS.has(p.slug) && !ARTIFACT_SLUGS.has(p.slug));

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tech-2";
/** md+ row grid: Build | Detail | Latency | State (shared by the column labels and every row). */
const GRID_MD = "md:grid-cols-[minmax(0,1.1fr)_minmax(0,1.5fr)_minmax(9.5rem,auto)_10.5rem]";

function host(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

interface Summary {
  /** Display headline — leads with what works. */
  headline: string;
  /** Mono sub-line: the failures and declared caveats, or what the visitor should rely on instead. */
  meta: string | null;
  /** Tint of the headline / dot: the worst measured state. */
  state: HealthState | null;
}

function summary(snapshot: StatusSnapshot, healths: ProjectHealth[]): Summary {
  const { phase } = snapshot;
  if (phase === "unavailable") {
    return { headline: "Live check not available here", meta: "Static mirror · project cards show declared status.", state: null };
  }
  if (healths.length === 0) {
    return phase === "error"
      ? { headline: "Live check unavailable", meta: "Project cards show declared status.", state: null }
      : { headline: `Checking ${PROBED.length} live builds…`, meta: null, state: null };
  }
  const state = worstState(healths);
  const count = (s: HealthState) => healths.filter((h) => h.state === s).length;
  const ok = count("operational");
  const partial = healths.filter((h) => h.declaredPartial).length;
  const meta = [
    count("down") > 0 ? `${count("down")} down` : null,
    count("degraded") > 0 ? `${count("degraded")} degraded` : null,
    partial > 0 ? `${partial} partial (declared)` : null,
  ].filter(Boolean);
  return {
    headline: ok === healths.length ? `All ${healths.length} live builds operational` : `${ok} of ${healths.length} live builds operational`,
    meta: meta.length > 0 ? meta.join(" · ") : null,
    state,
  };
}

/** "Checked 12 s ago" — the only part of the panel that ticks (kept out of the live region). */
function CheckedAgo({ healths, failed }: { healths: ProjectHealth[]; failed: boolean }) {
  const now = useNowSeconds();
  const times = healths.map((h) => Date.parse(h.checkedAt)).filter(Number.isFinite);
  const oldest = times.length > 0 ? Math.min(...times) : NaN;
  return (
    <span>
      {failed ? "Refresh failed · last check " : "Checked "}
      <span className="normal-case tabular-nums">
        {now === 0 || !Number.isFinite(oldest) ? "…" : formatAgo(oldest, now * 1000)}
      </span>
    </span>
  );
}

function RetryButton({ className }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={refreshStatus}
      className={cn(
        "inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line px-3.5 font-mono text-[10.5px] tracking-[0.16em] text-paper/85 uppercase transition-colors duration-300 hover:border-tech-2/60 hover:text-paper motion-reduce:transition-none",
        FOCUS,
        className,
      )}
    >
      <RotateCw aria-hidden="true" className="size-3.5" />
      Retry
    </button>
  );
}

function StateBadge({ health, pending }: { health: ProjectHealth | null; pending: boolean }) {
  if (!health) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1 font-mono text-[10px] leading-none tracking-[0.16em] text-mute uppercase">
        <span
          aria-hidden="true"
          className={cn("size-1.5 rounded-full bg-status-idle", pending && "motion-safe:animate-pulse")}
        />
        {pending ? "Checking" : "No data"}
      </span>
    );
  }
  const tone = HEALTH_TONE[health.state];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] leading-none font-medium tracking-[0.16em] whitespace-nowrap uppercase transition-colors duration-500 motion-reduce:transition-none",
        tone.chip,
      )}
    >
      <span aria-hidden="true" className={cn("size-1.5 rounded-full", tone.dot)} />
      {HEALTH_LABEL[health.state]}
    </span>
  );
}

/** Muted, outlined: a declared caveat sits beside the measured badge, never replaces it. */
function DeclaredBadge() {
  return (
    <span
      title="Declared in the project data, not measured: part of the system behind this build is offline."
      className="inline-flex items-center rounded-full border border-dashed border-paper/20 px-2.5 py-1 font-mono text-[10px] leading-none tracking-[0.16em] whitespace-nowrap text-paper/60 uppercase"
    >
      Partial · declared
    </span>
  );
}

/** "UI 80 ms · API 1.24 s" — the backend number is the one that matters, so it is never hidden. */
function Latency({ health }: { health: ProjectHealth | null }) {
  if (!health) {
    return <span className="font-mono text-[11px] text-mute">—</span>;
  }
  const parts = latencyParts(health);
  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-2 font-mono text-[11px] md:justify-end whitespace-nowrap tabular-nums">
      {parts.map((p, i) => (
        <Fragment key={p.label}>
          {i > 0 ? (
            <span aria-hidden="true" className="text-paper/30">
              ·
            </span>
          ) : null}
          <span>
            <span className="text-mute">{p.label} </span>
            <span className={p.measured ? "text-paper/90" : HEALTH_TONE[health.state].text}>{p.value}</span>
          </span>
        </Fragment>
      ))}
    </span>
  );
}

function StatusRow({ project, health, pending }: { project: TechProject; health: ProjectHealth | null; pending: boolean }) {
  return (
    <li className={cn("grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-5 py-4 md:gap-x-6 md:px-7", GRID_MD)}>
      <div className="min-w-0">
        <p className="font-display text-[15px] leading-tight font-semibold tracking-tight text-balance text-paper">
          {project.title}
        </p>
        <p className="mt-1 truncate font-mono text-[10.5px] tracking-[0.06em] text-mute">
          {project.liveUrl ? host(project.liveUrl) : ""}
        </p>
      </div>

      <div className="flex flex-col items-end gap-1.5 justify-self-end md:order-last">
        <StateBadge health={health} pending={pending} />
        {project.declaredPartial ? (
          <span className="hidden md:inline-flex">
            <DeclaredBadge />
          </span>
        ) : null}
      </div>

      {/* < md: the declared caveat gets its own line so the title keeps the row width. */}
      {project.declaredPartial ? (
        <div className="col-span-2 md:hidden">
          <DeclaredBadge />
        </div>
      ) : null}

      <p className="col-span-2 min-w-0 font-mono text-[11px] leading-relaxed text-paper/70 md:col-span-1">
        {health ? health.reason : pending ? "Probing…" : "No data"}
      </p>

      <div className="col-span-2 justify-self-start md:col-span-1 md:justify-self-end md:text-right">
        <Latency health={health} />
      </div>
    </li>
  );
}

function MetaLine({ items, className }: { items: ReactNode[]; className?: string }) {
  const shown = items.filter(Boolean);
  return (
    <div className={cn("flex flex-wrap items-center gap-x-2 gap-y-1", className)}>
      {shown.map((item, i) => (
        <Fragment key={i}>
          {i > 0 ? (
            <span aria-hidden="true" className="text-paper/30">
              ·
            </span>
          ) : null}
          {item}
        </Fragment>
      ))}
    </div>
  );
}

/**
 * /tech "System status": the measured state of every public web build (Operational / Degraded / Down),
 * frontend and API latency, and an honest reason, refreshed every minute while the tab is visible.
 * Declared caveats (`declaredPartial`) are shown as their own muted badge, never as a measured state.
 * Downloads (APK releases) are listed as artifacts, not probed. Reads the shared `/api/status` store,
 * so it adds no requests beyond the cards' chips.
 */
export default function SystemStatus() {
  const snapshot = useStatusProbe();
  const { phase, results, refreshing, error } = snapshot;
  const healths = results
    ? PROBED.map((p) => projectHealth(p, results)).filter((h): h is ProjectHealth => h !== null)
    : [];
  const byslug = new Map(healths.map((h) => [h.slug, h]));
  const { headline, meta, state } = summary(snapshot, healths);
  const pending = phase === "idle" || phase === "loading";
  const emptyError = phase === "error" && healths.length === 0;

  if (PROBED.length === 0) return null;

  return (
    <section aria-labelledby="system-status-title" className="container-x relative pb-12 md:pb-16">
      <Reveal y={16} blur={0} amount={0}>
        {/* Opaque data surface: nothing from the 3D field behind shows through the 10-11 px mono rows. */}
        <div className="relative overflow-hidden rounded-2xl border border-line bg-ink-2">
          {/* Header */}
          <div className="flex flex-col gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-start sm:justify-between md:px-7">
            <div className="min-w-0">
              <h2
                id="system-status-title"
                className="flex items-center gap-2.5 font-mono text-[11px] tracking-[0.2em] text-mute uppercase"
              >
                <span aria-hidden="true" className="relative inline-flex size-2 shrink-0">
                  {state === "operational" ? (
                    <span className="absolute inset-0 rounded-full bg-status-ok opacity-60 motion-safe:animate-ping" />
                  ) : null}
                  <span
                    className={cn(
                      "relative inline-block size-2 rounded-full transition-colors duration-500 motion-reduce:transition-none",
                      state ? HEALTH_TONE[state].dot : "bg-status-idle",
                      pending && "motion-safe:animate-pulse",
                    )}
                  />
                </span>
                System status
              </h2>
              <div role="status">
                <p
                  className={cn(
                    "mt-1.5 font-display text-lg leading-tight font-bold tracking-tight md:text-xl",
                    state ? HEALTH_TONE[state].text : "text-paper/85",
                  )}
                >
                  {headline}
                </p>
                {meta ? (
                  <p className="mt-1 font-mono text-[11px] leading-relaxed tracking-[0.04em] text-paper/60">{meta}</p>
                ) : null}
              </div>
            </div>

            {phase !== "unavailable" && !emptyError ? (
              <MetaLine
                className="font-mono text-[10.5px] tracking-[0.12em] text-mute uppercase sm:justify-end sm:pt-0.5"
                items={[
                  healths.length > 0 ? <CheckedAgo key="ago" healths={healths} failed={Boolean(error)} /> : null,
                  <span key="every">
                    {refreshing ? (
                      "Refreshing…"
                    ) : (
                      <>
                        Refreshes every <span className="normal-case tabular-nums">{STATUS_TTL_S} s</span>
                      </>
                    )}
                  </span>,
                  error && !refreshing ? <RetryButton key="retry" className="-my-2" /> : null,
                ]}
              />
            ) : null}
          </div>

          {emptyError ? (
            /* One empty-state row instead of a wall of "No data". */
            <div className="flex flex-col gap-3 px-5 py-6 sm:flex-row sm:items-center sm:justify-between md:px-7">
              <p className="font-mono text-[11px] leading-relaxed text-paper/70">
                The status service did not answer. {PROBED.length} live builds are normally checked here.
              </p>
              {refreshing ? (
                <span className="font-mono text-[10.5px] tracking-[0.16em] text-mute uppercase">Retrying…</span>
              ) : (
                <RetryButton className="self-start sm:self-auto" />
              )}
            </div>
          ) : (
            <>
              {/* Column labels (md+) */}
              <div
                aria-hidden="true"
                className={cn(
                  "hidden gap-x-6 border-b border-line px-7 py-2.5 font-mono text-[10px] tracking-[0.2em] text-mute uppercase md:grid",
                  GRID_MD,
                )}
              >
                <span>Build</span>
                <span>Detail</span>
                <span className="text-right">Latency</span>
                <span className="text-right">State</span>
              </div>

              <ul className="divide-y divide-line" aria-busy={pending}>
                {PROBED.map((project) => (
                  <StatusRow
                    key={project.slug}
                    project={project}
                    health={byslug.get(project.slug) ?? null}
                    pending={pending || (refreshing && !byslug.has(project.slug))}
                  />
                ))}
              </ul>
            </>
          )}

          {/* Footer: artifacts, method + honesty notes */}
          <div className="flex flex-col gap-3 border-t border-line bg-paper/[0.02] px-5 py-4 md:px-7">
            {ARTIFACT_PROJECTS.length > 0 ? (
              <p className="font-mono text-[10.5px] leading-relaxed text-paper/60">
                <span className="tracking-[0.16em] text-mute uppercase">Artifacts</span>
                <span aria-hidden="true" className="text-paper/30">
                  {" "}
                  ·{" "}
                </span>
                {ARTIFACT_PROJECTS.map((p) => p.title).join(", ")} — Android APKs on GitHub Releases. Downloads, not
                services, so they are not probed.
              </p>
            ) : null}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="max-w-2xl font-mono text-[10.5px] leading-relaxed text-paper/55">
                {phase === "unavailable"
                  ? "This static mirror has no server runtime, so project chips show the declared state from the last deploy."
                  : `Probed server-side (HEAD, 6 s timeout, cached ${STATUS_TTL_S} s). UI = the public build (CDN edge); API = its backend. Free-tier APIs sleep when idle and read as Degraded while they cold-start.`}
                {UNLISTED.length > 0 ? ` No public build: ${UNLISTED.map((p) => p.title).join(", ")}.` : ""}
              </p>
              {phase !== "unavailable" ? (
                <a
                  href="/api/status"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    "-my-2 inline-flex min-h-11 shrink-0 items-center gap-1.5 self-start font-mono text-[10.5px] tracking-[0.16em] text-paper/75 uppercase transition-colors duration-300 hover:text-tech-2 sm:self-auto",
                    FOCUS,
                  )}
                >
                  Raw JSON
                  <ArrowUpRight aria-hidden="true" className="size-3.5" />
                  <span className="sr-only"> (status API, opens in a new tab)</span>
                </a>
              ) : null}
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
