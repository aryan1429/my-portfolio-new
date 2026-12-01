import type { HealthState } from "@/lib/status/health";

/** State → token classes (`--color-status-*` in globals.css). Literal strings so Tailwind sees them. */
export const HEALTH_TONE: Record<HealthState, { text: string; dot: string; border: string; bg: string; chip: string }> = {
  operational: {
    text: "text-status-ok",
    dot: "bg-status-ok",
    border: "border-status-ok/35",
    bg: "bg-status-ok/10",
    chip: "border-status-ok/35 bg-status-ok/10 text-status-ok",
  },
  degraded: {
    text: "text-status-warn",
    dot: "bg-status-warn",
    border: "border-status-warn/35",
    bg: "bg-status-warn/10",
    chip: "border-status-warn/35 bg-status-warn/10 text-status-warn",
  },
  down: {
    text: "text-status-down",
    dot: "bg-status-down",
    border: "border-status-down/40",
    bg: "bg-status-down/10",
    chip: "border-status-down/40 bg-status-down/10 text-status-down",
  },
};

/**
 * Declared status (from data: LIVE / UI LIVE / APK / OFFLINE) → chip classes. Same tokens as the
 * measured states, so "UI live" (declared partial) and "Degraded" (measured) share one amber.
 */
export const DECLARED_TONE: Record<"live" | "partial" | "apk" | "offline", { chip: string; dot: string }> = {
  live: { chip: HEALTH_TONE.operational.chip, dot: HEALTH_TONE.operational.dot },
  partial: { chip: HEALTH_TONE.degraded.chip, dot: HEALTH_TONE.degraded.dot },
  apk: { chip: "border-tech-2/35 bg-tech-2/10 text-tech-2", dot: "bg-tech-2" },
  offline: { chip: "border-line bg-paper/[0.04] text-paper/60", dot: "bg-paper/40" },
};
