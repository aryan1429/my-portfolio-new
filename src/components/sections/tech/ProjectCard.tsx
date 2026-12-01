"use client";

import { useState, type MouseEvent, type SyntheticEvent } from "react";
import Image from "next/image";
import { ArrowUpRight, CodeXml, Lock, Plus } from "lucide-react";
import { HudFrame, TiltCard } from "@/components/motion";
import type { TechProject } from "@/data/types";
import { cn } from "@/lib/cn";
import { warmBackend } from "./BackendWarmup";
import StatusChip from "./StatusChip";
import { isHttpUrl, pad2, projectImages } from "./utils";

const MAX_CHIPS = 5;

type Orientation = "pending" | "landscape" | "portrait";

/** Visual size on the lg grid: 1 column, 2 columns, or a full-width horizontal hero row. */
export type CardSize = "default" | "large" | "wide";

function readOrientation(e: SyntheticEvent<HTMLImageElement>): Orientation {
  const img = e.currentTarget;
  return img.naturalHeight > img.naturalWidth ? "portrait" : "landscape";
}

function externalProps(href: string) {
  return isHttpUrl(href) ? { target: "_blank", rel: "noopener noreferrer" } : {};
}

/** Card links sit above the card-wide "open" overlay; their clicks must not open the dialog. */
const stop = (e: MouseEvent) => e.stopPropagation();

/**
 * Card media. Landscape screenshots fill the frame (cover + hover zoom); portrait app screens are
 * detected on load and laid out as a row of device screens (cover in the middle, up to two gallery
 * shots either side) over a blurred backdrop of the cover.
 */
function CardMedia({ project, size }: { project: TechProject; size: CardSize }) {
  const [orientation, setOrientation] = useState<Orientation>("pending");
  const portrait = orientation === "portrait";
  const side = projectImages(project)
    .filter((src) => src !== project.image)
    .slice(0, 2);

  return (
    <>
      {portrait ? (
        <Image
          src={project.image}
          alt=""
          aria-hidden="true"
          fill
          sizes="20vw"
          className="scale-125 object-cover opacity-40 blur-2xl"
        />
      ) : null}

      <div
        className={cn(
          "absolute inset-0 flex items-center justify-center gap-[4%] transition-transform duration-700 ease-expo group-hover:scale-[1.06] motion-reduce:transition-none",
          portrait && "py-[6%]",
        )}
      >
        {portrait && side[0] ? <SideScreen src={side[0]} /> : null}
        <div
          className={cn(
            "relative",
            portrait
              ? "aspect-[9/19] h-full overflow-hidden rounded-[0.9rem] border border-white/10 shadow-[0_20px_50px_-20px_rgb(0_0_0/0.9)]"
              : "size-full",
          )}
        >
          <Image
            src={project.image}
            alt={`${project.title} — screenshot`}
            fill
            sizes={
              portrait
                ? "(min-width: 1024px) 14vw, (min-width: 768px) 22vw, 40vw"
                : size === "wide"
                  ? "(min-width: 1280px) 58vw, 100vw"
                  : size === "large"
                    ? "(min-width: 1024px) 66vw, 100vw"
                    : "(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
            }
            onLoad={(e) => setOrientation(readOrientation(e))}
            className={cn(
              "object-cover object-top transition-opacity duration-700",
              orientation === "pending" ? "opacity-0" : "opacity-100",
            )}
          />
        </div>
        {portrait && side[1] ? <SideScreen src={side[1]} /> : null}
      </div>
    </>
  );
}

function SideScreen({ src }: { src: string }) {
  return (
    <div className="relative hidden aspect-[9/19] h-[84%] overflow-hidden rounded-[0.8rem] border border-white/10 opacity-70 sm:block">
      <Image src={src} alt="" aria-hidden="true" fill sizes="(min-width: 1024px) 12vw, 20vw" className="object-cover object-top" />
    </div>
  );
}

const FOCUS_RING = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tech-2";

/**
 * Direct links on the card: primary Live (liveLabel), secondary Code, or a muted "Private repo" tag.
 * The row is click-through (pointer-events-none) except for the links themselves, so empty space
 * still opens the dialog via the title button's overlay.
 */
function CardActions({ project, wide }: { project: TechProject; wide: boolean }) {
  const { liveUrl, repoUrl, repoPrivate, title } = project;
  const warm = () => warmBackend(project.warmUrl);
  const pill = cn(
    "pointer-events-auto inline-flex items-center gap-1.5 rounded-full font-medium transition-colors duration-300",
    wide ? "px-4 py-2.5 text-sm" : "px-3.5 py-2 text-[13px]",
    FOCUS_RING,
  );

  return (
    <div className="pointer-events-none relative z-30 flex flex-wrap items-center gap-2 border-t border-line pt-4">
      {liveUrl ? (
        <a
          href={liveUrl}
          {...externalProps(liveUrl)}
          onClick={stop}
          onPointerEnter={warm}
          onFocus={warm}
          className={cn(pill, "bg-tech text-paper shadow-[0_8px_24px_-10px_var(--color-tech)] hover:bg-[#6d7cff]")}
        >
          {project.liveLabel ?? "Live"}
          <ArrowUpRight className="size-3.5" aria-hidden="true" />
          <span className="sr-only">
            {` — ${title}`}
            {isHttpUrl(liveUrl) ? " (opens in a new tab)" : ""}
          </span>
        </a>
      ) : null}

      {repoUrl && !repoPrivate ? (
        <a
          href={repoUrl}
          {...externalProps(repoUrl)}
          onClick={stop}
          className={cn(pill, "border border-line bg-ink/60 text-paper/85 hover:border-tech-2/60 hover:text-paper")}
        >
          <CodeXml className="size-3.5 text-tech-2" aria-hidden="true" />
          Code
          <ArrowUpRight className="size-3.5" aria-hidden="true" />
          <span className="sr-only">
            {` — ${title} source on GitHub`}
            {isHttpUrl(repoUrl) ? " (opens in a new tab)" : ""}
          </span>
        </a>
      ) : repoPrivate ? (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-line px-3 py-1.5 font-mono text-[10.5px] uppercase tracking-[0.14em] text-mute">
          <Lock className="size-3" aria-hidden="true" />
          Private repo
        </span>
      ) : null}

      <span
        aria-hidden="true"
        className="ml-auto inline-flex items-center gap-1 font-mono text-[10.5px] uppercase tracking-[0.16em] text-mute transition-colors duration-300 group-hover:text-tech-2"
      >
        Details
        <Plus className="size-3 transition-transform duration-500 group-hover:rotate-90" />
      </span>
    </div>
  );
}

export interface ProjectCardProps {
  project: TechProject;
  /** 1-based position in the full project list. */
  index: number;
  total: number;
  onOpen: (slug: string, trigger: HTMLElement) => void;
  /** Registers the card's open button (focus restore target). */
  buttonRef?: (el: HTMLButtonElement | null) => void;
  /** Size on the lg grid (from `packGrid`). Below lg every card stacks media over body. */
  size?: CardSize;
}

/**
 * Grid card: media with scan-lines + sweep on hover, HUD brackets, status chip, "01/08" index,
 * category tags, title, summary, honest live note, stack chips and direct Live / Code links.
 * The title button's ::after stretches over the whole card, so the card is one accessible
 * "open project" target; the Live / Code links sit above it and open in a new tab.
 * `wide` lays the card out horizontally from xl (full-width hero row); below xl it stacks, because at
 * 1024-1279px the side-by-side media box is too narrow for a landscape screenshot and crops its edges.
 */
export default function ProjectCard({ project, index, total, onOpen, buttonRef, size = "default" }: ProjectCardProps) {
  // The badge only rides on something the visitor can actually open.
  const featured = Boolean(project.featured && project.liveUrl);
  const wide = size === "wide";
  const chips = project.stack.slice(0, wide ? MAX_CHIPS + 2 : MAX_CHIPS);
  const more = project.stack.length - chips.length;

  return (
    <TiltCard max={size === "default" ? 5 : wide ? 2 : 3.5} glareOpacity={0.14} hoverScale={wide ? 1.005 : 1.01} className="h-full rounded-2xl">
      <article
        className={cn(
          "group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-ink-2/80 transition-colors duration-500 hover:border-tech/45 has-[:focus-visible]:border-tech-2/70",
          wide && "xl:flex-row",
        )}
      >
        {/* Media */}
        <div
          className={cn(
            "relative aspect-[16/10] overflow-hidden border-b border-line bg-ink",
            wide
              ? "lg:aspect-[16/8] xl:aspect-auto xl:min-h-[clamp(20rem,27vw,26rem)] xl:w-[58%] xl:shrink-0 xl:border-r xl:border-b-0"
              : "lg:aspect-auto lg:h-[clamp(15rem,20vw,19rem)]",
          )}
        >
          <CardMedia project={project} size={size} />

          {/* Scan-lines + one sweep per hover */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(to_bottom,rgb(255_255_255/0.07)_0px,rgb(255_255_255/0.07)_1px,transparent_1px,transparent_4px)] opacity-0 mix-blend-overlay transition-opacity duration-500 group-hover:opacity-100"
          />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-1/3 -translate-y-full bg-linear-to-b from-transparent via-tech-2/25 to-transparent opacity-0 transition-[transform,opacity] duration-[1100ms] ease-cut group-hover:translate-y-[300%] group-hover:opacity-100 motion-reduce:hidden" />
          </div>
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-linear-to-t from-ink/80 via-transparent to-transparent" />

          <HudFrame
            size={12}
            inset={10}
            label={project.year ? `${pad2(index)} · ${project.year}` : `PRJ_${pad2(index)}`}
            className="opacity-60 transition-opacity duration-500 group-hover:opacity-100"
          />

          {featured ? (
            <span className="absolute right-3 top-3 z-10 rounded-full border border-tech-2/40 bg-ink/85 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-tech-2">
              Featured
            </span>
          ) : null}
        </div>

        {/* Body */}
        <div className={cn("flex flex-1 flex-col gap-4 p-5 md:p-6", wide && "lg:gap-5 lg:p-8 xl:p-9")}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex shrink-0 items-center gap-2.5">
              <StatusChip project={project} />
              <p className="font-mono text-[11px] tabular-nums tracking-[0.14em] text-mute">
                <span className="text-tech-2">{pad2(index)}</span>/{pad2(total)}
              </p>
            </div>
            <ul className="flex flex-wrap justify-end gap-1.5" aria-label="Categories">
              {project.categories.map((c) => (
                <li
                  key={c}
                  className="flex items-center gap-1.5 rounded-full border border-line px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-paper/70"
                >
                  <span aria-hidden="true" className="size-1 rounded-full bg-tech" />
                  {c}
                </li>
              ))}
            </ul>
          </div>

          <h3
            className={cn(
              "font-display font-bold leading-[1.02] tracking-[-0.02em]",
              wide
                ? "text-[clamp(1.6rem,3vw,2.75rem)]"
                : size === "large"
                  ? "text-[clamp(1.6rem,3vw,2.5rem)]"
                  : "text-[clamp(1.45rem,2.2vw,1.9rem)]",
            )}
          >
            <button
              type="button"
              ref={buttonRef}
              data-cursor="Open"
              aria-haspopup="dialog"
              onClick={(e) => onOpen(project.slug, e.currentTarget)}
              className="text-balance text-left transition-colors duration-300 after:absolute after:inset-0 after:z-20 after:rounded-2xl after:content-[''] group-hover:text-tech-2 focus-visible:outline-none"
            >
              {project.title}
              <span className="sr-only"> — open project details</span>
            </button>
          </h3>

          <p className={cn("max-w-prose text-sm leading-relaxed text-paper/70 md:text-[15px]", wide && "lg:text-base")}>
            {project.summary}
          </p>

          {project.liveNote ? (
            <p className="flex gap-2 font-mono text-[10.5px] leading-relaxed text-mute">
              <span aria-hidden="true" className="text-tech-2/70">
                {"//"}
              </span>
              <span className="line-clamp-2">{project.liveNote}</span>
            </p>
          ) : null}

          <ul className="mt-auto flex flex-wrap gap-1.5 pt-1" aria-label="Stack">
            {chips.map((s) => (
              <li key={s} className="rounded-md border border-line bg-ink/50 px-2 py-1 font-mono text-[10.5px] text-paper/75">
                {s}
              </li>
            ))}
            {more > 0 ? (
              <li className="rounded-md border border-tech/40 px-2 py-1 font-mono text-[10.5px] text-tech-2">
                +{more}
                <span className="sr-only"> more</span>
              </li>
            ) : null}
          </ul>

          <CardActions project={project} wide={wide} />
        </div>
      </article>
    </TiltCard>
  );
}
