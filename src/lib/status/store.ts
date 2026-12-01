"use client";

import { useSyncExternalStore } from "react";
import { isProbeResult, STATUS_PROBE_ENABLED, STATUS_TTL_S, type ProbeResult } from "./types";

/**
 * One shared client store for `/api/status`: however many components read it (the /tech panel, every
 * card's live dot, the home Ship log), there is a single request at a time.
 *
 * - First fetch after hydration, when the browser is idle (never blocks rendering).
 * - Auto-refresh every `STATUS_TTL_S` while the tab is visible and something is subscribed;
 *   paused while hidden, caught up on return.
 * - A failed refresh keeps the last good results (and says so) instead of blanking the UI.
 */

export type StatusPhase = "idle" | "loading" | "ready" | "error" | "unavailable";

export interface StatusSnapshot {
  phase: StatusPhase;
  results: ProbeResult[] | null;
  /** When the last successful response arrived (client clock). */
  fetchedAt: number | null;
  /** Last failure message; cleared on success. Set together with stale `results` when a refresh fails. */
  error: string | null;
  refreshing: boolean;
}

const REFRESH_MS = STATUS_TTL_S * 1000;
const CLIENT_TIMEOUT_MS = 15_000;
const ENDPOINT = "/api/status";

const INITIAL: StatusSnapshot = {
  phase: STATUS_PROBE_ENABLED ? "idle" : "unavailable",
  results: null,
  fetchedAt: null,
  error: null,
  refreshing: false,
};

let snapshot: StatusSnapshot = INITIAL;
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | null = null;
let inflight = false;
/** The first (idle-time) load has been queued; remounts during hydration must not queue another. */
let started = false;
/** Results younger than this are reused when consumers remount (route changes, re-renders). */
const FRESH_MS = 10_000;

function emit(patch: Partial<StatusSnapshot>) {
  snapshot = { ...snapshot, ...patch };
  for (const listener of listeners) listener();
}

function visible(): boolean {
  return typeof document === "undefined" || document.visibilityState === "visible";
}

function clearTimer() {
  if (timer !== null) clearTimeout(timer);
  timer = null;
}

/** Next refresh, counted from the last successful fetch (or an explicit delay); only while visible and subscribed. */
function schedule(delay?: number) {
  clearTimer();
  if (!STATUS_PROBE_ENABLED || listeners.size === 0 || !visible()) return;
  const age = snapshot.fetchedAt === null ? Infinity : Date.now() - snapshot.fetchedAt;
  const wait = delay ?? Math.max(0, REFRESH_MS - age);
  timer = setTimeout(() => void load(), wait);
}

async function load(force = false): Promise<void> {
  if (!STATUS_PROBE_ENABLED || inflight) return;
  if (!force && snapshot.fetchedAt !== null && Date.now() - snapshot.fetchedAt < FRESH_MS) {
    schedule();
    return;
  }
  inflight = true;
  clearTimer();
  emit({ phase: snapshot.results ? snapshot.phase : "loading", refreshing: true });
  try {
    const res = await fetch(ENDPOINT, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(CLIENT_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const body: unknown = await res.json();
    if (!Array.isArray(body) || !body.every(isProbeResult)) throw new Error("Unexpected response");
    emit({ phase: "ready", results: body, fetchedAt: Date.now(), error: null, refreshing: false });
  } catch (error) {
    const message =
      error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")
        ? "Status probe timed out"
        : "Status probe unreachable";
    // Keep the last good results; retry sooner than a full interval when there is nothing to show.
    emit({ phase: snapshot.results ? "ready" : "error", error: message, refreshing: false });
    inflight = false;
    schedule(snapshot.results ? REFRESH_MS : REFRESH_MS / 2);
    return;
  }
  inflight = false;
  schedule();
}

function onVisibility() {
  if (visible()) schedule();
  else clearTimer();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (listeners.size === 1 && STATUS_PROBE_ENABLED) {
    document.addEventListener("visibilitychange", onVisibility);
    if (!started) {
      // First load after hydration, off the critical path.
      started = true;
      const start = () => void load();
      if ("requestIdleCallback" in window) window.requestIdleCallback(start, { timeout: 2000 });
      else setTimeout(start, 600);
    } else {
      schedule();
    }
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      clearTimer();
      document.removeEventListener("visibilitychange", onVisibility);
    }
  };
}

const getSnapshot = () => snapshot;
const getServerSnapshot = () => INITIAL;

/** Live `/api/status` results shared by every consumer on the page. */
export function useStatusProbe(): StatusSnapshot {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** Manual retry (error state). No-op while a request is in flight. */
export function refreshStatus(): void {
  void load(true);
}

/* ------------------------------------------------------------------------------------------------
 * Shared 1 Hz clock for "checked Xs ago" labels (one interval for the whole page).
 * ----------------------------------------------------------------------------------------------*/

const clockListeners = new Set<() => void>();
let clockTimer: ReturnType<typeof setInterval> | null = null;
let nowSec = 0;

function subscribeClock(listener: () => void): () => void {
  clockListeners.add(listener);
  if (clockTimer === null) {
    nowSec = Math.floor(Date.now() / 1000);
    clockTimer = setInterval(() => {
      nowSec = Math.floor(Date.now() / 1000);
      for (const l of clockListeners) l();
    }, 1000);
  }
  return () => {
    clockListeners.delete(listener);
    if (clockListeners.size === 0 && clockTimer !== null) {
      clearInterval(clockTimer);
      clockTimer = null;
    }
  };
}

const getClock = () => (clockTimer === null ? Math.floor(Date.now() / 1000) : nowSec);
const getServerClock = () => 0;

/** Current time in whole seconds (0 during SSR / hydration — render a placeholder for 0). */
export function useNowSeconds(): number {
  return useSyncExternalStore(subscribeClock, getClock, getServerClock);
}
