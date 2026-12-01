"use client";

import { useEffect } from "react";
import { techProjects } from "@/data/portfolio";

/** sessionStorage flag: the idle warm-up runs once per browser session (shared by every page that mounts it). */
const SESSION_KEY = "aa-backend-warmup-v1";
/** Re-ping a backend on link hover/focus at most this often (Render free tier sleeps after ~15 min idle). */
const REWARM_MS = 5 * 60 * 1000;

const WARM_URLS = Array.from(
  new Set(techProjects.map((p) => p.warmUrl).filter((url): url is string => Boolean(url))),
);

const lastPing = new Map<string, number>();

function ping(url: string) {
  lastPing.set(url, Date.now());
  // Opaque no-cors request: we only want the free-tier server to start booting; the response is irrelevant.
  fetch(url, { mode: "no-cors", cache: "no-store" }).catch(() => {});
}

/**
 * Wake a project's free-tier backend right before someone opens its live demo (call on hover / focus
 * of the "Live" link). Throttled per URL; no-op without a `warmUrl`.
 */
export function warmBackend(url: string | undefined): void {
  if (!url) return;
  const last = lastPing.get(url) ?? 0;
  if (Date.now() - last < REWARM_MS) return;
  ping(url);
}

/**
 * Once per browser session, after the page goes idle, pings every `techProjects[].warmUrl` so the
 * free-tier (Render) backends are already awake by the time a visitor clicks a live demo. Renders nothing.
 */
export default function BackendWarmup() {
  useEffect(() => {
    if (WARM_URLS.length === 0) return;
    try {
      if (window.sessionStorage.getItem(SESSION_KEY)) return;
    } catch {
      // Storage blocked (private mode / policy): warm anyway, just without the once-per-session guard.
    }

    let cancelled = false;
    const run = () => {
      if (cancelled) return;
      try {
        window.sessionStorage.setItem(SESSION_KEY, String(Date.now()));
      } catch {
        // ignore
      }
      for (const url of WARM_URLS) ping(url);
    };

    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(run, { timeout: 4000 });
      return () => {
        cancelled = true;
        window.cancelIdleCallback(id);
      };
    }
    const timer = setTimeout(run, 1500);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  return null;
}
