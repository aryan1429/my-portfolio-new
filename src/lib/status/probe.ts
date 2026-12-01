/**
 * Server-only status probe. Imported only by `src/app/api/status/route.ts`.
 * Each target gets one `PROBE_TIMEOUT_MS` budget: HEAD first (no body), falling back to GET when the
 * server rejects HEAD (405 / 501 — e.g. FastAPI roots). Bodies are never read.
 */

import { PROBE_TARGETS, type ProbeTarget } from "./targets";
import { PROBE_TIMEOUT_MS, type ProbeResult } from "./types";

const HEADERS = {
  "user-agent": "portfolio-status-probe/1.0",
  accept: "text/html,application/json;q=0.9,*/*;q=0.5",
};

async function request(url: string, method: "HEAD" | "GET", signal: AbortSignal): Promise<Response> {
  const res = await fetch(url, { method, redirect: "follow", signal, headers: HEADERS });
  // Never download the body: status + headers are all the probe needs.
  await res.body?.cancel().catch(() => {});
  return res;
}

function isTimeout(error: unknown): boolean {
  return error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
}

async function probeOne(target: ProbeTarget): Promise<ProbeResult> {
  const signal = AbortSignal.timeout(PROBE_TIMEOUT_MS);
  const started = performance.now();
  const base = { slug: target.slug, kind: target.kind, url: target.url };
  try {
    let res = await request(target.url, "HEAD", signal);
    if (res.status === 405 || res.status === 501) res = await request(target.url, "GET", signal);
    return {
      ...base,
      ok: res.status >= 200 && res.status < 400,
      statusCode: res.status,
      latencyMs: Math.round(performance.now() - started),
      checkedAt: new Date().toISOString(),
    };
  } catch (error) {
    return {
      ...base,
      ok: false,
      statusCode: null,
      latencyMs: Math.round(performance.now() - started),
      checkedAt: new Date().toISOString(),
      error: isTimeout(error) ? "timeout" : "network",
    };
  }
}

/** Probes every target in parallel; resolves in at most ~`PROBE_TIMEOUT_MS`. Never rejects. */
export async function probeAll(): Promise<ProbeResult[]> {
  return Promise.all(PROBE_TARGETS.map(probeOne));
}
