import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  advanceClock,
  getNow,
  getOffsetMs,
  jumpTo,
  resetOffset,
  setOffsetMs,
  TICK_MS,
  useNow,
} from './clock';

const REAL_NOW = '2026-12-14T03:00:00.000Z';

beforeEach(() => {
  window.sessionStorage.clear();
  vi.useFakeTimers();
  vi.setSystemTime(new Date(REAL_NOW));
});

afterEach(() => {
  vi.useRealTimers();
  window.sessionStorage.clear();
});

describe('app clock', () => {
  it('is the real time when there is no offset', () => {
    expect(getOffsetMs()).toBe(0);
    expect(getNow().toISOString()).toBe(REAL_NOW);
  });

  it('adds the offset to the real time', () => {
    setOffsetMs(60 * 60 * 1000);
    expect(getNow().toISOString()).toBe('2026-12-14T04:00:00.000Z');
  });

  it('goes back to the real time after a reset', () => {
    setOffsetMs(24 * 60 * 60 * 1000);
    resetOffset();
    expect(getOffsetMs()).toBe(0);
    expect(getNow().toISOString()).toBe(REAL_NOW);
  });

  it('keeps the offset in sessionStorage', () => {
    setOffsetMs(5000);
    expect(window.sessionStorage.getItem('app-clock-offset-ms')).toBe('5000');
    resetOffset();
    expect(window.sessionStorage.getItem('app-clock-offset-ms')).toBeNull();
  });

  it('ignores a stored value that is not a number', () => {
    window.sessionStorage.setItem('app-clock-offset-ms', 'abc');
    expect(getOffsetMs()).toBe(0);
  });

  it('useNow follows the offset', () => {
    setOffsetMs(60 * 60 * 1000);
    const { result } = renderHook(() => useNow());
    expect(result.current.toISOString()).toBe('2026-12-14T04:00:00.000Z');
  });

  it('advances cumulatively and jumps to a given time', () => {
    advanceClock(60 * 60 * 1000);
    advanceClock(60 * 60 * 1000);
    expect(getNow().toISOString()).toBe('2026-12-14T05:00:00.000Z');
    jumpTo(new Date('2026-12-15T03:00:00.000Z'));
    expect(getNow().toISOString()).toBe('2026-12-15T03:00:00.000Z');
  });

  it('useNow updates when the offset changes and on every tick', () => {
    const { result } = renderHook(() => useNow());
    act(() => advanceClock(60 * 60 * 1000));
    expect(result.current.toISOString()).toBe('2026-12-14T04:00:00.000Z');
    act(() => {
      vi.advanceTimersByTime(TICK_MS);
    });
    expect(result.current.toISOString()).toBe('2026-12-14T04:00:30.000Z');
  });
});
