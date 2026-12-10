import { describe, expect, it } from 'vitest';
import { clients, therapists } from './seed-data';

const availableAt = (weekday: number, hour: number) =>
  therapists.filter((t) => t.slots.some((s) => s.weekday === weekday && s.hour === hour)).length;

describe('seed data', () => {
  it('has 5 therapists and 3 clients with unique emails', () => {
    expect(therapists).toHaveLength(5);
    expect(clients).toHaveLength(3);
    expect(new Set([...therapists, ...clients].map((u) => u.email)).size).toBe(8);
  });

  it('has no duplicate or out-of-range slots', () => {
    for (const { slots } of therapists) {
      expect(new Set(slots.map((s) => `${s.weekday}-${s.hour}`)).size).toBe(slots.length);
      for (const { weekday, hour } of slots) {
        expect(weekday >= 1 && weekday <= 7 && hour >= 8 && hour <= 17).toBe(true);
      }
    }
  });

  it.each([1, 2, 3, 4, 5, 6, 7])('meets the demo guarantees on weekday %i', (weekday) => {
    expect(availableAt(weekday, 10)).toBeGreaterThanOrEqual(3);
    expect(availableAt(weekday, 17)).toBe(1);
    expect(availableAt(weekday, 12)).toBe(0);
  });
});
