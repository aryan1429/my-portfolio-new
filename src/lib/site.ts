/** Site-wide constants: canonical URL, primary navigation, route → side mapping. */

export type RouteSide = "home" | "tech" | "edits" | "contact";

function resolveSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL;
  if (vercel) return `https://${vercel.replace(/\/+$/, "")}`;
  return "http://localhost:3000";
}

/** Absolute origin used for metadataBase, sitemap and robots. Set NEXT_PUBLIC_SITE_URL in production. */
export const siteUrl: string = resolveSiteUrl();

export interface NavItem {
  href: "/" | "/tech" | "/edits" | "/contact";
  label: string;
  /** Two-digit index shown next to the link ("01"). */
  index: string;
  side: RouteSide;
}

export const navItems: readonly NavItem[] = [
  { href: "/", label: "Home", index: "01", side: "home" },
  { href: "/tech", label: "Tech", index: "02", side: "tech" },
  { href: "/edits", label: "Edits", index: "03", side: "edits" },
  { href: "/contact", label: "Contact", index: "04", side: "contact" },
];

/** Strip query/hash and trailing slashes: "/tech/?a#b" → "/tech". */
export function normalizePath(path: string): string {
  const clean = path.split(/[?#]/)[0] ?? "/";
  const trimmed = clean.replace(/\/+$/, "");
  return trimmed === "" ? "/" : trimmed;
}

const SIDE_PREFIXES: ReadonlyArray<readonly [string, RouteSide]> = [
  ["/tech", "tech"],
  ["/edits", "edits"],
  ["/contact", "contact"],
];

export function getRouteSide(pathname: string | null | undefined): RouteSide {
  if (!pathname) return "home";
  const p = normalizePath(pathname);
  for (const [prefix, side] of SIDE_PREFIXES) {
    if (p === prefix || p.startsWith(`${prefix}/`)) return side;
  }
  return "home";
}

/** Human label for a route ("/edits" → "Edits"); falls back to the last path segment. */
export function getRouteLabel(path: string): string {
  const p = normalizePath(path);
  const item = navItems.find((n) => n.href === p);
  if (item) return item.label;
  const last = p.split("/").filter(Boolean).pop();
  if (!last) return "Home";
  const words = decodeURIComponent(last).replace(/[-_]+/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** sessionStorage key set once the intro preloader has played. */
export const PRELOADED_KEY = "aa:preloaded";

/**
 * Inline <head> script: runs before first paint so the route accent (data-side) and the
 * preloader skip flag are correct on hard loads — no flash of the wrong state. The intro only plays
 * when a session enters on "/": deep links, repeat visits and reduced motion skip it.
 */
export const bootScript = `(function(){try{var d=document.documentElement,p=location.pathname.replace(/\\/+$/,"")||"/",s="home",m=${JSON.stringify(
  SIDE_PREFIXES,
)};for(var i=0;i<m.length;i++){if(p===m[i][0]||p.indexOf(m[i][0]+"/")===0){s=m[i][1];break}}d.setAttribute("data-side",s);var r=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;if(r||p!=="/"||sessionStorage.getItem(${JSON.stringify(
  PRELOADED_KEY,
)})==="1")d.setAttribute("data-preloaded","")}catch(e){document.documentElement.setAttribute("data-preloaded","")}})();`;

/* ───────────────────────────── Display helpers (pure: data is passed in) ───────────────────────────── */

/**
 * Primary role line: "Full-Stack Developer · Video Editor & Motion Graphics Artist". A middot (not "&")
 * joins the roles because the second role already contains an ampersand.
 */
export function formatRoles(roles: readonly string[], count = 2): string {
  return roles.slice(0, count).join(" · ");
}

export interface AvailabilitySummary {
  /** Leading status, e.g. "Available for work" (the text before the em dash). */
  status?: string;
  /** The "open to …" list, full-time first, e.g. ["Full-time opportunities", "Internships", …]. */
  openTo: string[];
  /** Response-time sentence, e.g. "Typically replies within 24 hours". */
  reply?: string;
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Ranking for the "open to" list: what a hiring reader looks for comes first. */
function openToRank(item: string): number {
  if (/full[\s-]?time/i.test(item)) return 0;
  if (/intern/i.test(item)) return 1;
  if (/freelance/i.test(item)) return 2;
  return 3;
}

/**
 * Split `profile.availability` into scannable parts without adding facts: every word shown comes from
 * the source sentence. Returns null when there is no availability text.
 */
export function parseAvailability(text: string | undefined): AvailabilitySummary | null {
  if (!text?.trim()) return null;
  const status = /^(.{1,48}?)\s[—–]\s/.exec(text)?.[1]?.trim();
  const list = /\bopen to ([^.]+)/i.exec(text)?.[1] ?? "";
  const openTo = list
    .split(/,\s*(?:and\s+)?|\s+and\s+/i)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s, i) => ({ s: capitalize(s), i }))
    .sort((a, b) => openToRank(a.s) - openToRank(b.s) || a.i - b.i)
    .map(({ s }) => s);
  const reply = /\b(typically replies[^.]*)/i.exec(text)?.[1]?.trim();
  return { status, openTo, reply: reply ? capitalize(reply) : undefined };
}
