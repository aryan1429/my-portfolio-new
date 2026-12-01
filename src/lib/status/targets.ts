import { techProjects } from "@/data/portfolio";
import type { TechProject } from "@/data/types";
import type { ProbeKind } from "./types";

export interface ProbeTarget {
  slug: string;
  kind: ProbeKind;
  url: string;
}

function isHttps(url: string | undefined): url is string {
  return Boolean(url && /^https:\/\//i.test(url));
}

/**
 * A downloadable artifact (an APK on GitHub Releases), not a running service. Timing github.com
 * measures GitHub, not the project, so these are listed as artifacts and never probed.
 */
export function isArtifactUrl(url: string): boolean {
  try {
    const { hostname, pathname } = new URL(url);
    return hostname === "github.com" || hostname.endsWith(".github.com") || /\.apk$/i.test(pathname);
  } catch {
    return false;
  }
}

/**
 * Every URL the status probe checks: each service's `liveUrl`, plus its `warmUrl` backend when present.
 * Artifact links (GitHub Releases / APKs) are left out — they are not services.
 * The list is fixed at build time from `src/data/portfolio.ts` — the probe never takes a URL from the
 * request, so `/api/status` cannot be turned into an open proxy (no SSRF surface).
 */
export const PROBE_TARGETS: readonly ProbeTarget[] = techProjects.flatMap((p) => {
  if (!isHttps(p.liveUrl) || isArtifactUrl(p.liveUrl)) return [];
  const targets: ProbeTarget[] = [{ slug: p.slug, kind: "live", url: p.liveUrl }];
  if (isHttps(p.warmUrl)) targets.push({ slug: p.slug, kind: "warm", url: p.warmUrl });
  return targets;
});

/** Slugs that get a live probe (services with a public build). */
export const PROBED_SLUGS: ReadonlySet<string> = new Set(
  PROBE_TARGETS.filter((t) => t.kind === "live").map((t) => t.slug),
);

/** Public downloads (APK releases): shown as artifacts, never as Operational / Degraded. */
export const ARTIFACT_PROJECTS: readonly TechProject[] = techProjects.filter(
  (p) => isHttps(p.liveUrl) && isArtifactUrl(p.liveUrl),
);
