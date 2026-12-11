import { describe, expect, it } from 'vitest';
import { canComplete, getAppointmentState } from './lifecycle';

const slotStart = new Date('2026-12-14T03:00:00.000Z');
const open = { slotStart, completedAt: null };
const at = (offsetMs: number) => new Date(slotStart.getTime() + offsetMs);
const HOUR = 60 * 60 * 1000;

describe('getAppointmentState', () => {
  it.each([
    ['one second before the start', -1000, 'booked'],
    ['exactly at the start', 0, 'ongoing'],
    ['one second before the end', HOUR - 1000, 'ongoing'],
    ['exactly at the end', HOUR, 'awaiting'],
  ])('is correct %s', (_label, offset, expected) => {
    expect(getAppointmentState(open, at(offset))).toBe(expected);
  });

  it('is completed whenever completed_at is set', () => {
    const done = { slotStart, completedAt: at(HOUR) };
    expect(getAppointmentState(done, at(-HOUR))).toBe('completed');
  });

  it('allows completion only after the start and before completion', () => {
    expect(canComplete('booked')).toBe(false);
    expect(canComplete('ongoing')).toBe(true);
    expect(canComplete('awaiting')).toBe(true);
    expect(canComplete('completed')).toBe(false);
  });
});
