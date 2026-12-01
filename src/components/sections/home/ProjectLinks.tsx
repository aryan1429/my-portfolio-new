"use client";

import type { SVGProps } from "react";
import { ArrowUpRight, Lock } from "lucide-react";
import type { TechProject } from "@/data/types";
import { cn } from "@/lib/cn";
import { warmBackend } from "@/components/sections/tech/BackendWarmup";
import { projectStatus, repoHref, type ProjectStatus, type ProjectStatusKind } from "./data";

/**
 * Small building blocks for project links on the home page: an honest status chip, a direct external
 * "Open" link (re-wakes a free-tier backend on hover / focus) and a "Code" link.
 */

const CHIP: Record<ProjectStatusKind, { box: string; dot: string }> = {
  live: { box: "border-emerald-400/35 bg-emerald-400/10 text-emerald-300", dot: "bg-emerald-400 shadow-[0_0_8px_rgb(52_211_153)]" },
  partial: { box: "border-edit-2/35 bg-edit-2/10 text-edit-2", dot: "bg-edit-2" },
  apk: { box: "border-tech-2/35 bg-tech-2/10 text-tech-2", dot: "bg-tech-2" },
  offline: { box: "border-line bg-paper/[0.04] text-paper/60", dot: "bg-paper/40" },
};

type ChipStatus = Pick<ProjectStatus, "kind" | "label"> & { description?: string };

export function StatusChip({ status, className }: { status: ChipStatus; className?: string }) {
  const tone = CHIP[status.kind];
  return (
    <span
      title={status.description}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] leading-none font-medium tracking-[0.16em] whitespace-nowrap uppercase",
        tone.box,
        className,
      )}
    >
      <span aria-hidden="true" className="relative inline-flex size-1.5">
        {status.kind === "live" && (
          <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400/70 motion-reduce:hidden" />
        )}
        <span className={cn("relative inline-block size-1.5 rounded-full", tone.dot)} />
      </span>
      {status.label}
    </span>
  );
}

const BUTTON =
  "inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 font-mono text-[11px] leading-none font-medium tracking-[0.14em] whitespace-nowrap uppercase transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tech-2";

/** Direct external link to the live build (or APK). Renders nothing without a liveUrl. */
export function LiveLink({ project, className }: { project: TechProject; className?: string }) {
  if (!project.liveUrl) return null;
  const apk = projectStatus(project).kind === "apk";
  const wake = () => warmBackend(project.warmUrl);
  return (
    <a
      href={project.liveUrl}
      target="_blank"
      rel="noopener noreferrer"
      data-cursor={apk ? "APK" : "Open"}
      onPointerEnter={wake}
      onFocus={wake}
      aria-label={`${project.title}: ${project.liveLabel ?? "open live site"} (opens in a new tab)`}
      className={cn(BUTTON, "group/live bg-tech text-paper hover:bg-tech-2 hover:text-ink", className)}
    >
      {apk ? "Get APK" : "Open"}
      <ArrowUpRight
        aria-hidden="true"
        className="size-3.5 transition-transform duration-300 ease-expo group-hover/live:rotate-45"
      />
    </a>
  );
}

/** Source link, or a muted "Private repo" marker. Renders nothing when neither applies. */
export function CodeLink({ project, className }: { project: TechProject; className?: string }) {
  if (project.repoUrl) {
    return (
      <a
        href={repoHref(project.repoUrl)}
        target="_blank"
        rel="noopener noreferrer"
        data-cursor="Code"
        aria-label={`${project.title}: source code on GitHub (opens in a new tab)`}
        className={cn(
          BUTTON,
          "group/code border border-paper/20 text-paper/85 hover:border-paper/60 hover:text-paper",
          className,
        )}
      >
        Code
        <ArrowUpRight
          aria-hidden="true"
          className="size-3.5 transition-transform duration-300 ease-expo group-hover/code:rotate-45"
        />
      </a>
    );
  }
  if (project.repoPrivate) {
    return (
      <span className={cn(BUTTON, "border border-dashed border-line px-3 text-paper/45", className)}>
        <Lock aria-hidden="true" className="size-3" />
        Private repo
      </span>
    );
  }
  return null;
}

/* Brand marks (lucide-react 1.x ships no brand icons). */

export function GithubIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" focusable="false" {...props}>
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}

export function LinkedinIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false" {...props}>
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.125 2.062 2.062 0 0 1 0 4.125zM7.119 20.452H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  );
}
