import type { TechCategory, TechProject } from "@/data/types";

/** Active grid filter: every project or one category. */
export type TechFilter = "All" | TechCategory;

/** Two-digit index: 3 → "03". */
export function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/** Every image of a project for the gallery: the gallery when present (cover included once), else the cover. */
export function projectImages(project: TechProject): string[] {
  const gallery = project.gallery?.filter(Boolean) ?? [];
  if (gallery.length === 0) return [project.image];
  return gallery.includes(project.image) ? gallery : [project.image, ...gallery];
}

/** Unique stack entries across projects, in first-seen order. */
export function uniqueStack(projects: readonly TechProject[]): string[] {
  const seen = new Set<string>();
  for (const p of projects) for (const s of p.stack) seen.add(s);
  return Array.from(seen);
}

export interface StackCount {
  name: string;
  count: number;
}

/** How many projects use each stack entry, most used first (ties keep first-seen order). */
export function stackFrequency(projects: readonly TechProject[]): StackCount[] {
  const counts = new Map<string, number>();
  for (const p of projects) {
    for (const s of new Set(p.stack)) counts.set(s, (counts.get(s) ?? 0) + 1);
  }
  return Array.from(counts, ([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
}

export function matchesFilter(project: TechProject, filter: TechFilter): boolean {
  return filter === "All" || project.categories.includes(filter);
}

export function isHttpUrl(href: string): boolean {
  return /^https?:\/\//i.test(href);
}

/* ------------------------------------------------------------------------------------------------
 * Live status (derived from data only)
 * ----------------------------------------------------------------------------------------------*/

export type ProjectStatusKind = "live" | "apk" | "partial" | "offline";

export interface ProjectStatus {
  kind: ProjectStatusKind;
  /** Short chip text. */
  label: string;
  /** Longer screen-reader / tooltip text. */
  description: string;
}

/**
 * One source of truth for the status chip:
 * - no `liveUrl` → OFFLINE
 * - `liveLabel` mentions APK → APK (download)
 * - `liveUrl` + `declaredPartial` data flag → UI LIVE (partial; never inferred from `liveNote` copy)
 * - otherwise → LIVE
 */
export function projectStatus(project: TechProject): ProjectStatus {
  if (!project.liveUrl) {
    return { kind: "offline", label: "Offline", description: "Live demo currently offline" };
  }
  if (/\bapk\b/i.test(project.liveLabel ?? "")) {
    return { kind: "apk", label: "APK", description: "Android app — APK download available" };
  }
  if (project.declaredPartial) {
    return { kind: "partial", label: "UI live", description: "Partially live — frontend up, part of the backend offline" };
  }
  return { kind: "live", label: "Live", description: "Live and reachable" };
}

/* ------------------------------------------------------------------------------------------------
 * Grid packing
 * ----------------------------------------------------------------------------------------------*/

export type LgSpan = 1 | 2 | 3;
export type MdSpan = 1 | 2;

export interface GridSlot {
  project: TechProject;
  /** Columns on the lg 3-column grid (3 = full-width horizontal "hero" card). */
  lg: LgSpan;
  /** Columns on the md 2-column grid. */
  md: MdSpan;
}

/**
 * Which projects get the big (2-column / hero) tiles. The big image should sell something the visitor
 * can open, so only fully live projects qualify: featured + live first, then — to keep as many big
 * tiles as there are featured projects in the list — the next live projects in display order.
 * A featured project whose demo is offline (no `liveUrl`) drops to a regular 1-column tile.
 */
export function prominentProjects(projects: readonly TechProject[]): Set<string> {
  const isLive = (p: TechProject) => projectStatus(p).kind === "live";
  const slots = projects.filter((p) => p.featured).length;
  const ranked = [
    ...projects.filter((p) => p.featured && isLive(p)),
    ...projects.filter((p) => !p.featured && isLive(p)),
  ];
  return new Set(ranked.slice(0, slots).map((p) => p.slug));
}

/**
 * Packs projects into rows that leave no holes: lg = 3 columns, md = 2 columns, mobile = 1.
 * "Featured" here means prominent (see `prominentProjects`). Featured projects are paired with one regular card per lg row (alternating sides); when the
 * remainder would leave a hole, the first featured project becomes a full-width hero row, unpaired
 * featured projects share a row 2+1, and leftover regular cards close the grid as 3 / 2+1 / 2+1+1+2
 * / full-width. Visual order = DOM order (no `grid-flow-dense` reshuffle). Works for any filter.
 */
export function packGrid(projects: readonly TechProject[]): GridSlot[] {
  const prominent = prominentProjects(projects);
  let featured = projects.filter((p) => prominent.has(p.slug));
  const regular = projects.filter((p) => !prominent.has(p.slug));

  const rows: Array<Array<{ project: TechProject; lg: LgSpan }>> = [];

  // Hero: needed when pairing would leave exactly two regular cards over (a 2+1 orphan row).
  const pairable = Math.min(featured.length, regular.length);
  if (pairable >= 1 && (regular.length - pairable) % 3 === 2) {
    rows.push([{ project: featured[0], lg: 3 }]);
    featured = featured.slice(1);
  }

  const pairs = Math.min(featured.length, regular.length);
  for (let i = 0; i < pairs; i++) {
    const big = { project: featured[i], lg: 2 as const };
    const small = { project: regular[i], lg: 1 as const };
    rows.push(i % 2 === 0 ? [big, small] : [small, big]);
  }

  // Featured projects without a partner: 2+1 rows, an odd one out becomes a hero row.
  const lonelyFeatured = featured.slice(pairs);
  for (let i = 0; i < lonelyFeatured.length; i += 2) {
    const a = lonelyFeatured[i];
    const b = lonelyFeatured[i + 1];
    rows.push(b ? [{ project: a, lg: 2 }, { project: b, lg: 1 }] : [{ project: a, lg: 3 }]);
  }

  // Remaining regular cards.
  const rest = regular.slice(pairs);
  const remainder = rest.length % 3;
  const tailSize = remainder === 1 && rest.length >= 4 ? 4 : remainder;
  const body = rest.slice(0, rest.length - tailSize);
  const tail = rest.slice(rest.length - tailSize);
  for (let i = 0; i < body.length; i += 3) rows.push(body.slice(i, i + 3).map((project) => ({ project, lg: 1 as const })));
  if (tail.length === 1) rows.push([{ project: tail[0], lg: 3 }]);
  if (tail.length === 2) rows.push([{ project: tail[0], lg: 2 }, { project: tail[1], lg: 1 }]);
  if (tail.length === 4) {
    rows.push([{ project: tail[0], lg: 2 }, { project: tail[1], lg: 1 }]);
    rows.push([{ project: tail[2], lg: 1 }, { project: tail[3], lg: 2 }]);
  }

  // md (2 columns): featured / hero cards take the full row; regular cards pair up, and the last
  // card of an odd run between two full rows widens to close the gap.
  const flat = rows.flat();
  const slots: GridSlot[] = flat.map(({ project, lg }) => ({
    project,
    lg,
    md: prominent.has(project.slug) || lg === 3 ? 2 : 1,
  }));
  let run: GridSlot[] = [];
  const closeRun = () => {
    if (run.length % 2 === 1) run[run.length - 1].md = 2;
    run = [];
  };
  for (const slot of slots) {
    if (slot.md === 2) closeRun();
    else run.push(slot);
  }
  closeRun();
  return slots;
}
