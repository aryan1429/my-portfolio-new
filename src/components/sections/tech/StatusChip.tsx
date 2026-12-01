import type { TechProject } from "@/data/types";
import { cn } from "@/lib/cn";
import { projectStatus, type ProjectStatusKind } from "./utils";

const TONE: Record<ProjectStatusKind, { chip: string; dot: string }> = {
  live: {
    chip: "border-emerald-400/35 text-emerald-300",
    dot: "bg-emerald-400 shadow-[0_0_8px_rgb(52_211_153/0.9)]",
  },
  apk: {
    chip: "border-tech-2/35 text-tech-2",
    dot: "bg-tech-2",
  },
  partial: {
    chip: "border-amber-400/35 text-amber-300",
    dot: "bg-amber-400",
  },
  offline: {
    chip: "border-line text-mute",
    dot: "bg-mute/70",
  },
};

/** Small mono status pill (LIVE / APK / UI LIVE / OFFLINE) derived from the project data. */
export default function StatusChip({ project, className }: { project: TechProject; className?: string }) {
  const status = projectStatus(project);
  const tone = TONE[status.kind];
  return (
    <span
      title={status.description}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border bg-ink/85 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em]",
        tone.chip,
        className,
      )}
    >
      <span aria-hidden="true" className="relative flex size-1.5">
        {status.kind === "live" ? (
          <span className="absolute inset-0 rounded-full bg-emerald-400 opacity-70 motion-safe:animate-ping" />
        ) : null}
        <span className={cn("relative size-1.5 rounded-full", tone.dot)} />
      </span>
      {status.label}
      <span className="sr-only"> — {status.description}</span>
    </span>
  );
}
