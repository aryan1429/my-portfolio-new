/**
 * Live project status — shared contract between the server probe (`/api/status`) and the client UI.
 * Client-safe: types and constants only.
 */

/** `live` = the public build a visitor opens; `warm` = the free-tier backend behind it (`warmUrl`). */
export type ProbeKind = "live" | "warm";

/** One probed URL, as returned by `GET /api/status` (the response body is `ProbeResult[]`). */
export interface ProbeResult {
  slug: string;
  kind: ProbeKind;
  url: string;
  /** Final response was 2xx/3xx (redirects followed). */
  ok: boolean;
  /** HTTP status of the final response; `null` when no response arrived (timeout / network error). */
  statusCode: number | null;
  /** Wall-clock time until response headers (or until the probe gave up). */
  latencyMs: number;
  /** ISO timestamp of when this URL was probed (the response may be served from cache, up to ~60 s old). */
  checkedAt: string;
  /** Why no response arrived. */
  error?: "timeout" | "network";
}

/** Per-request probe budget (HEAD, plus a GET fallback inside the same budget). */
export const PROBE_TIMEOUT_MS = 6_000;
/** Server cache / CDN max-age (`CDN-Cache-Control`) and the client auto-refresh interval. */
export const STATUS_TTL_S = 60;
/** A reachable build slower than this is reported as degraded. */
export const SLOW_MS = 3_000;

/** False on the static export (no server runtime → no `/api/status`); set in next.config.ts. */
export const STATUS_PROBE_ENABLED = process.env.NEXT_PUBLIC_STATUS_PROBE !== "0";

export function isProbeResult(value: unknown): value is ProbeResult {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.slug === "string" &&
    (v.kind === "live" || v.kind === "warm") &&
    typeof v.url === "string" &&
    typeof v.ok === "boolean" &&
    (v.statusCode === null || typeof v.statusCode === "number") &&
    typeof v.latencyMs === "number" &&
    typeof v.checkedAt === "string"
  );
}
