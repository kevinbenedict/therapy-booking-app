// App clock (spec 6.7): the only place that reads the real time.
// "Now" is the real time plus an offset in milliseconds kept in sessionStorage, so the demo
// control can jump forward in this browser session only. The server never sees the offset.
import { useEffect, useState } from 'react';

const OFFSET_KEY = 'app-clock-offset-ms';
export const TICK_MS = 30_000;

const listeners = new Set<() => void>();

function notify(): void {
  listeners.forEach((listener) => listener());
}

export function getOffsetMs(): number {
  try {
    const value = Number(window.sessionStorage.getItem(OFFSET_KEY));
    return Number.isFinite(value) ? value : 0;
  } catch {
    return 0;
  }
}

export function setOffsetMs(ms: number): void {
  try {
    window.sessionStorage.setItem(OFFSET_KEY, String(ms));
  } catch {
    // Storage unavailable: the clock simply stays on real time.
  }
  notify();
}

export function resetOffset(): void {
  try {
    window.sessionStorage.removeItem(OFFSET_KEY);
  } catch {
    // Nothing to reset.
  }
  notify();
}

export function getNow(): Date {
  return new Date(Date.now() + getOffsetMs());
}

export function advanceClock(ms: number): void {
  setOffsetMs(getOffsetMs() + ms);
}

/** Moves the app clock so that "now" is `target`. */
export function jumpTo(target: Date): void {
  setOffsetMs(target.getTime() - Date.now());
}

/** "Now" for rendering: refreshed every 30 seconds and whenever the offset changes. */
export function useNow(): Date {
  const [now, setNow] = useState(getNow);
  useEffect(() => {
    const update = () => setNow(getNow());
    listeners.add(update);
    const timer = window.setInterval(update, TICK_MS);
    return () => {
      listeners.delete(update);
      window.clearInterval(timer);
    };
  }, []);
  return now;
}
