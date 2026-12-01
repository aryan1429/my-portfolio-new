"use client";

import { projectStatus } from "@/components/sections/tech/utils";
import type { TechProject } from "@/data/types";
import { cn } from "@/lib/cn";
import {
  HEALTH_LABEL,
  healthRank,
  latencyParts,
  latencyText,
  projectHealth,
  type HealthState,
  type ProjectHealth,
} from "@/lib/status/health";
import { useStatusProbe } from "@/lib/status/store";
import { PROBED_SLUGS } from "@/lib/status/targets";
import { DECLARED_TONE, HEALTH_TONE } from "./tone";

const STATES: readonly HealthState[] = ["operational", "degraded", "down"];

/** Measured state for a probed project, or null while loading / on error / on the static export. */
export function useProjectHealth(project: TechProject): ProjectHealth | null {
  const { results } = useStatusProbe();
  if (!PROBED_SLUGS.has(project.slug) || !results) return null;
  return projectHealth(project, results);
}

/**
 * One status chip per project: the declared status from data (LIVE / UI LIVE / APK) and, for probed
 * services, the measured latency inside the same pill — "● LIVE · 80 ms", "● LIVE · API 1.24 s".
 * Tone = the worse of declared and measured, so a cold backend turns a LIVE chip amber and a declared
 * partial never reads green. Unprobed projects (APKs, offline demos) show the declared chip only.
 */
export default function LiveStatusChip({ project, className }: { project: TechProject; className?: string }) {
  const declared = projectStatus(project);
  const { phase } = useStatusProbe();
  const health = useProjectHealth(project);
  const probed = PROBED_SLUGS.has(project.slug);
  const pending = probed && !health && (phase === "idle" || phase === "loading");

  let chip = DECLARED_TONE[declared.kind].chip;
  let dot = DECLARED_TONE[declared.kind].dot;
  let state: HealthState | null = null;
  if (health) {
    const declaredRank = declared.kind === "partial" ? 1 : 0;
    state = STATES[Math.max(declaredRank, healthRank(health.state))];
    chip = HEALTH_TONE[state].chip;
    dot = HEALTH_TONE[state].dot;
  }

  // Lead with the backend number when there is one: a CDN frontend always reads ~80 ms.
  const parts = health ? latencyParts(health) : [];
  const shown = parts.find((p) => p.label === "API") ?? parts[0];
  const detail = health
    ? `${declared.description}. Live check: ${HEALTH_LABEL[health.state]} — ${health.reason}. ${latencyText(health)}.`
    : `${declared.description}.${probed && phase === "error" ? " Live check unavailable." : ""}`;

  return (
    <span
      title={detail}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] leading-none font-medium tracking-[0.16em] whitespace-nowrap uppercase transition-colors duration-500 motion-reduce:transition-none",
        chip,
        className,
      )}
    >
      <span aria-hidden="true" className="relative inline-flex size-1.5">
        {state === "operational" ? (
          <span className={cn("absolute inset-0 rounded-full opacity-60 motion-safe:animate-ping", dot)} />
        ) : null}
        <span
          className={cn(
            "relative inline-block size-1.5 rounded-full transition-colors duration-500",
            pending ? "bg-status-idle motion-safe:animate-pulse" : dot,
          )}
        />
      </span>
      <span aria-hidden="true">{declared.label}</span>
      {shown ? (
        <span aria-hidden="true" className="tracking-[0.04em] normal-case tabular-nums">
          <span className="opacity-50">·</span> {shown.label === "API" ? `API ${shown.value}` : shown.value}
        </span>
      ) : pending ? (
        // Reserve roughly the latency's width so the row does not shift when it lands.
        <span aria-hidden="true" className="inline-block min-w-[6ch] tracking-[0.04em] normal-case opacity-50">
          · ···
        </span>
      ) : null}
      <span className="sr-only">{detail}</span>
    </span>
  );
}

/**
 * Visible reason when the live check is not Operational ("API cold-starting"), so touch and keyboard
 * users see why a chip is amber or red without a hover tooltip. Renders nothing otherwise.
 */
export function LiveReason({ project, className }: { project: TechProject; className?: string }) {
  const health = useProjectHealth(project);
  if (!health || health.state === "operational") return null;
  return (
    <p
      className={cn(
        "flex items-start gap-2 font-mono text-[11px] leading-relaxed",
        HEALTH_TONE[health.state].text,
        className,
      )}
    >
      <span aria-hidden="true" className={cn("mt-[0.45em] inline-block size-1 shrink-0 rounded-full", HEALTH_TONE[health.state].dot)} />
      <span>
        <span className="sr-only">Live check: </span>
        {health.reason}
      </span>
    </p>
  );
}
