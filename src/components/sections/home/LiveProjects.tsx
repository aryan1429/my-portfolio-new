import { ArrowUpRight } from "lucide-react";
import TransitionLink from "@/components/layout/TransitionLink";
import { Reveal, SectionHeading } from "@/components/motion";
import type { TechProject } from "@/data/types";
import { cn } from "@/lib/cn";
import { codeOnlyTechProjects, linkHost, liveTechProjects, pad2, projectStatus } from "./data";
import LiveStatusChip, { LiveReason } from "@/components/status/LiveStatusChip";
import { CodeLink, LiveLink, StatusChip } from "./ProjectLinks";

const LIVE = liveTechProjects;
const CODE_ONLY = codeOnlyTechProjects;
const WARMS_BACKENDS = LIVE.some((p) => Boolean(p.warmUrl));
const STACK_LIMIT = 4;

function ShipRow({ project, index }: { project: TechProject; index: number }) {
  const status = projectStatus(project);
  const stack = project.stack.slice(0, STACK_LIMIT);
  const more = project.stack.length - stack.length;
  return (
    <li
      className={cn(
        "group/row relative grid gap-4 border-t border-line px-5 py-6 transition-colors duration-500 first:border-t-0 md:px-7",
        "hover:bg-tech/[0.05] focus-within:bg-tech/[0.05]",
        "lg:grid-cols-[3.5rem_minmax(0,1.45fr)_minmax(0,1fr)_minmax(13rem,auto)] lg:items-center lg:gap-8",
      )}
    >
      {/* Accent bar drawn on hover / focus. */}
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-px origin-top scale-y-0 bg-linear-to-b from-tech to-tech-2 transition-transform duration-500 ease-expo group-hover/row:scale-y-100 group-focus-within/row:scale-y-100"
      />

      {/* Index only: the header already states the total ("07 public builds"). */}
      <span className="font-mono text-[11px] tracking-[0.2em] text-tech tabular-nums lg:self-start lg:pt-1.5">
        {pad2(index + 1)}
      </span>

      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h3 className="font-display text-xl leading-tight font-bold tracking-tight text-paper md:text-2xl">
            {project.title}
          </h3>
          {/* Declared status + measured latency in one chip ("● LIVE · 80 ms"). */}
          <LiveStatusChip project={project} />
        </div>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-paper/75 md:text-[0.95rem]">{project.summary}</p>
        {project.liveNote && (
          <p
            className={cn(
              "mt-2.5 flex items-start gap-2 font-mono text-[11px] leading-relaxed",
              status.kind === "partial" ? "text-status-warn/90" : "text-paper/55",
            )}
          >
            <span aria-hidden="true" className="mt-[0.45em] inline-block size-1 shrink-0 rounded-full bg-current" />
            {project.liveNote}
          </p>
        )}
        <LiveReason project={project} className="mt-1.5" />
      </div>

      {stack.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label={`${project.title} stack`}>
          {stack.map((item) => (
            <li
              key={item}
              className="rounded-full border border-tech/25 bg-ink/60 px-2.5 py-1 font-mono text-[10px] text-paper/80 transition-colors duration-500 group-hover/row:border-tech/45"
            >
              {item}
            </li>
          ))}
          {more > 0 && <li className="px-1 py-1 font-mono text-[10px] text-mute">+{more}</li>}
        </ul>
      )}

      <div className="flex flex-col gap-2.5 lg:items-end">
        {project.liveUrl && (
          <span className="truncate font-mono text-[10px] tracking-[0.12em] text-paper/45 lowercase lg:max-w-[16rem]">
            {linkHost(project.liveUrl)}
          </span>
        )}
        <div className="flex flex-wrap items-center gap-2 lg:justify-end">
          <LiveLink project={project} />
          <CodeLink project={project} />
        </div>
      </div>
    </li>
  );
}

/**
 * 01 — Ship log: every tech project with a public build, one click from the home page, with an honest
 * status chip (Live / UI live / APK) and its note. Projects without a public build are listed under it.
 */
export default function LiveProjects() {
  if (LIVE.length === 0) return null;

  return (
    <section id="live" aria-labelledby="live-title" className="relative scroll-mt-20 py-20 md:py-28">
      <div className="container-x">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeading
            id="live-title"
            index="01"
            side="tech"
            eyebrow="Live projects"
            title="Ship log"
            description="Every project with a public build — one click away. Each chip states what is declared (fully live, UI-only, or an Android APK); for running services its colour and latency come from a live server-side check."
          />
          <Reveal y={10} blur={0} className="shrink-0">
            <ul className="flex flex-wrap gap-2 lg:justify-end" aria-label="Status legend">
              <li>
                <StatusChip status={{ kind: "live", label: "Live" }} />
              </li>
              <li>
                <StatusChip status={{ kind: "partial", label: "UI live" }} />
              </li>
              <li>
                <StatusChip status={{ kind: "apk", label: "APK" }} />
              </li>
            </ul>
            <p className="mt-2.5 max-w-xs font-mono text-[10.5px] leading-relaxed text-paper/55 lg:text-right">
              Label = declared. Colour + latency = measured: green ok, amber slow or cold, red down.
            </p>
          </Reveal>
        </div>

        {/* The panel is very tall on phones (~2500px), so reveal as soon as any of it enters. */}
        <Reveal y={28} blur={0} amount={0} className="mt-12 md:mt-16">
          <div className="relative overflow-hidden rounded-2xl border border-line bg-ink/85 shadow-[0_30px_80px_-40px_rgb(91_108_255/0.35)]">
            {/* Hairline grid wash (decorative). */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent_70%)] bg-[linear-gradient(rgb(255_255_255/0.035)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/0.035)_1px,transparent_1px)] bg-[size:48px_48px]"
            />
            <div className="relative flex items-center justify-between gap-4 border-b border-line px-5 py-3 font-mono text-[10px] tracking-[0.2em] text-mute uppercase md:px-7">
              <span>
                <span className="text-tech">●</span> Ship log
              </span>
              <span className="tabular-nums">
                {pad2(LIVE.length)} public {LIVE.length === 1 ? "build" : "builds"}
              </span>
            </div>

            <ol className="relative">
              {LIVE.map((project, i) => (
                <ShipRow key={project.slug} project={project} index={i} />
              ))}
            </ol>

            {CODE_ONLY.length > 0 && (
              <div className="relative border-t border-line bg-paper/[0.02] px-5 py-5 md:px-7">
                <p className="font-mono text-[10px] tracking-[0.2em] text-mute uppercase">No public demo right now</p>
                <ul className="mt-3 space-y-3">
                  {CODE_ONLY.map((project) => (
                    <li key={project.slug} className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <span className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                          <span className="font-display text-base font-bold tracking-tight text-paper/90">
                            {project.title}
                          </span>
                          <StatusChip status={projectStatus(project)} />
                        </span>
                        {project.liveNote && (
                          <span className="mt-1 block font-mono text-[11px] leading-relaxed text-paper/50">
                            {project.liveNote}
                          </span>
                        )}
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <TransitionLink
                          href={`/tech#${project.slug}`}
                          label="Tech"
                          className="inline-flex items-center gap-1.5 rounded-full border border-paper/20 px-3.5 py-2 font-mono text-[11px] leading-none tracking-[0.14em] text-paper/85 uppercase transition-colors duration-300 hover:border-paper/60 hover:text-paper"
                        >
                          Screenshots
                        </TransitionLink>
                        <CodeLink project={project} />
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </Reveal>

        <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          {WARMS_BACKENDS ? (
            <p className="max-w-xl font-mono text-[11px] leading-relaxed text-paper/50">
              Free-tier backends are pinged in the background when this page loads, so they are waking up before you
              click.
            </p>
          ) : (
            <span />
          )}
          <TransitionLink
            href="/tech#projects"
            label="Tech"
            className="group inline-flex items-center gap-2 font-mono text-xs tracking-[0.18em] text-paper/80 uppercase transition-colors hover:text-tech-2"
          >
            Case studies & screenshots
            <ArrowUpRight
              aria-hidden="true"
              className="size-4 transition-transform duration-500 ease-expo group-hover:rotate-45"
            />
          </TransitionLink>
        </div>
      </div>
    </section>
  );
}
