// App clock (spec 6.7): the only place that reads the real time.
// "Now" is the real time plus an offset in milliseconds kept in sessionStorage, so the demo
// control (M4) can jump forward in this browser session only. The server never sees the offset.
import { useState } from 'react';

const OFFSET_KEY = 'app-clock-offset-ms';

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
}

export function resetOffset(): void {
  try {
    window.sessionStorage.removeItem(OFFSET_KEY);
  } catch {
    // Nothing to reset.
  }
}

export function getNow(): Date {
  return new Date(Date.now() + getOffsetMs());
}

/** The time when the component first rendered. The 30-second tick that keeps it fresh arrives in M4. */
export function useNow(): Date {
  const [now] = useState(getNow);
  return now;
}
