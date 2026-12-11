import { describe, expect, it } from 'vitest';
import { resolvePlan } from './seed-appointments';
import { clients, therapists } from './seed-data';

const WIB_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

// Seed days across a week and a month boundary, at times that straddle midnight WIB.
const seedDays = Array.from({ length: 21 }, (_, i) => new Date(Date.UTC(2026, 11, 25 + i, i % 2 ? 16 : 3, 30)));

describe('seed appointment plan', () => {
  it.each(seedDays.map((d) => [d.toISOString(), d] as const))('is valid for seed day %s', (_label, now) => {
    const items = resolvePlan(now);
    const keys = new Set<string>();
    for (const item of items) {
      const therapist = therapists.find((t) => t.email === item.therapistEmail);
      expect(therapist).toBeDefined();
      expect(clients.some((c) => c.email === item.clientEmail)).toBe(true);

      // On the hour, 08:00 to 17:00 WIB, and toggled on for that weekday.
      const wib = new Date(item.slotStart.getTime() + WIB_MS);
      const weekday = wib.getUTCDay() === 0 ? 7 : wib.getUTCDay();
      expect(wib.getUTCMinutes()).toBe(0);
      expect(wib.getUTCSeconds()).toBe(0);
      expect(wib.getUTCHours()).toBeGreaterThanOrEqual(8);
      expect(wib.getUTCHours()).toBeLessThanOrEqual(17);
      expect(therapist?.slots).toContainEqual({ weekday, hour: wib.getUTCHours() });

      keys.add(`${item.therapistEmail}|${item.slotStart.toISOString()}`);
      if (item.notes === null) {
        expect(item.completedAt).toBeNull();
        expect(item.slotStart.getTime()).toBeGreaterThan(now.getTime() + DAY_MS);
        expect(wib.getUTCHours()).not.toBe(10);
      } else {
        expect(item.notes.length).toBeGreaterThan(40);
        expect(item.completedAt && item.completedAt.getTime() < now.getTime()).toBe(true);
      }
    }
    expect(keys.size).toBe(items.length); // no two appointments share a therapist and slot
  });

  it('has 4 completed sessions with notes, from different therapists, and 2+ upcoming for terapis1', () => {
    const items = resolvePlan(new Date(Date.UTC(2026, 11, 11, 3)));
    const past = items.filter((i) => i.notes !== null);
    expect(past).toHaveLength(4);
    expect(new Set(past.map((i) => i.therapistEmail)).size).toBeGreaterThanOrEqual(3);
    expect(items.filter((i) => i.notes === null && i.therapistEmail === 'terapis1@demo.test').length).toBeGreaterThanOrEqual(2);
  });
});
