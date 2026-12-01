import type { TechProject } from "@/data/types";
import { cn } from "@/lib/cn";
import { DECLARED_TONE } from "@/components/status/tone";
import { projectStatus } from "./utils";

/** Small mono status pill (LIVE / APK / UI LIVE / OFFLINE) derived from the project data. */
export default function StatusChip({ project, className }: { project: TechProject; className?: string }) {
  const status = projectStatus(project);
  const tone = DECLARED_TONE[status.kind];
  return (
    <span
      title={status.description}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em]",
        tone.chip,
        className,
      )}
    >
      <span aria-hidden="true" className="relative flex size-1.5">
        {status.kind === "live" ? (
          <span className="absolute inset-0 rounded-full bg-status-ok opacity-70 motion-safe:animate-ping" />
        ) : null}
        <span className={cn("relative size-1.5 rounded-full", tone.dot)} />
      </span>
      {status.label}
      <span className="sr-only"> — {status.description}</span>
    </span>
  );
}
