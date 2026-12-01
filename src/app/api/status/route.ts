import { cacheLife } from "next/cache";
import { connection } from "next/server";
import { probeAll } from "@/lib/status/probe";
import { STATUS_TTL_S } from "@/lib/status/types";

/**
 * GET /api/status — reachability of every project's live build (and its free-tier backend).
 * Body: `ProbeResult[]` (see src/lib/status/types.ts). Public data only: no secrets, no visitor data.
 *
 * Two cache layers keep the probe off the hot path and bound the outbound traffic:
 * - `use cache` (cacheLife: revalidate 60 s, expire 2 min) → at most one probe run per instance per
 *   minute, concurrent requests share it. The short expire keeps it out of the build-time prerender.
 * - `CDN-Cache-Control: max-age=60, stale-while-revalidate` → the CDN answers repeat requests; browsers
 *   get `max-age=0, must-revalidate`, so each page load makes exactly one request and never reuses an old copy from its own cache.
 * Pages never await this: the UI fetches it client-side after hydration.
 *
 * Not built for the static export (next.config.ts drops `.ts` route files there).
 */
export async function GET() {
  await connection();
  const results = await cachedProbe();
  return Response.json(results, {
    headers: {
      // Browsers: always revalidate. A browser-level `stale-while-revalidate` would hand the UI a
      // response up to minutes old and fire a second, background request on every page load.
      "Cache-Control": "public, max-age=0, must-revalidate",
      // Shared caches only: Vercel's CDN (and other CDNs) honour CDN-Cache-Control; browsers ignore it.
      "CDN-Cache-Control": `public, max-age=${STATUS_TTL_S}, stale-while-revalidate=${STATUS_TTL_S * 5}`,
      "X-Content-Type-Options": "nosniff",
    },
  });
}

async function cachedProbe() {
  "use cache";
  cacheLife({ stale: 30, revalidate: STATUS_TTL_S, expire: STATUS_TTL_S * 2 });
  return probeAll();
}
