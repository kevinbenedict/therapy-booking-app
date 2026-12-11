import { describe, expect, it } from 'vitest';
import {
  buildDaySlots,
  calendarDateToKey,
  firstBookableDateKey,
  formatSlotRange,
  formatWibDate,
  formatWibTime,
  isoWeekday,
  isSlotInFuture,
  keyToCalendarDate,
  parseSlotParam,
  slotStartUtc,
  wibDateKey,
  wibHour,
  addDaysToKey,
  weekDateKeys,
} from './time';

const at = (iso: string) => new Date(iso);

describe('WIB conversion', () => {
  it('17:00 WIB is 10:00 UTC and 08:00 WIB is 01:00 UTC', () => {
    expect(slotStartUtc('2026-12-14', 17).toISOString()).toBe('2026-12-14T10:00:00.000Z');
    expect(slotStartUtc('2026-12-14', 8).toISOString()).toBe('2026-12-14T01:00:00.000Z');
  });

  it('00:00 WIB is 17:00 UTC on the previous day', () => {
    expect(slotStartUtc('2026-12-14', 0).toISOString()).toBe('2026-12-13T17:00:00.000Z');
  });

  it('shows UTC timestamps in WIB, including across midnight', () => {
    expect(formatWibTime(at('2026-12-14T03:00:00Z'))).toBe('10:00');
    expect(formatWibTime(at('2026-12-13T17:00:00Z'))).toBe('00:00');
    expect(wibDateKey(at('2026-12-13T16:59:59Z'))).toBe('2026-12-13');
    expect(wibDateKey(at('2026-12-13T17:00:00Z'))).toBe('2026-12-14');
    expect(wibHour(at('2026-12-14T10:00:00Z'))).toBe(17);
    expect(wibHour(at('2026-12-13T17:00:00Z'))).toBe(0);
  });

  it('formats dates in Indonesian and a slot as a one-hour range', () => {
    expect(formatWibDate(at('2026-12-14T03:00:00Z'))).toBe('Senin, 14 Desember 2026');
    expect(formatSlotRange(at('2026-12-14T03:00:00Z'))).toBe('10:00–11:00');
    expect(formatSlotRange(at('2026-12-13T16:00:00Z'))).toBe('23:00–00:00');
  });
});

describe('buildDaySlots', () => {
  it('builds the 10 hourly slots from 08:00 to 17:00 WIB', () => {
    const slots = buildDaySlots('2026-12-14');
    expect(slots).toHaveLength(10);
    expect(slots[0]?.hour).toBe(8);
    expect(slots[0]?.start.toISOString()).toBe('2026-12-14T01:00:00.000Z');
    expect(slots[9]?.hour).toBe(17);
    expect(slots[9]?.start.toISOString()).toBe('2026-12-14T10:00:00.000Z');
  });
});

describe('isoWeekday', () => {
  it('maps Monday to 1 and Sunday to 7', () => {
    expect(isoWeekday(at('2026-12-14T03:00:00Z'))).toBe(1);
    expect(isoWeekday(at('2026-12-16T03:00:00Z'))).toBe(3);
    expect(isoWeekday(at('2026-12-13T05:00:00Z'))).toBe(7);
  });

  it('uses the WIB day around midnight', () => {
    expect(isoWeekday(at('2026-12-13T16:59:59Z'))).toBe(7);
    expect(isoWeekday(at('2026-12-13T17:00:00Z'))).toBe(1);
  });
});

describe('isSlotInFuture', () => {
  it('is false for a slot that starts exactly now', () => {
    const start = at('2026-12-14T03:00:00Z');
    expect(isSlotInFuture(start, at('2026-12-14T02:59:59Z'))).toBe(true);
    expect(isSlotInFuture(start, at('2026-12-14T03:00:00Z'))).toBe(false);
  });
});

describe('firstBookableDateKey', () => {
  it('is today while a slot is left, tomorrow once the 17:00 slot has started', () => {
    expect(firstBookableDateKey(at('2026-12-14T03:00:00Z'))).toBe('2026-12-14');
    expect(firstBookableDateKey(at('2026-12-14T09:59:59Z'))).toBe('2026-12-14');
    expect(firstBookableDateKey(at('2026-12-14T10:00:00Z'))).toBe('2026-12-15');
  });
});

describe('date picker helpers', () => {
  it('round-trips a calendar day and a key', () => {
    expect(calendarDateToKey(new Date(2026, 11, 14))).toBe('2026-12-14');
    const date = keyToCalendarDate('2026-12-14');
    expect([date.getFullYear(), date.getMonth(), date.getDate()]).toEqual([2026, 11, 14]);
  });

  it('parses a slot parameter and rejects garbage', () => {
    expect(parseSlotParam('2026-12-14T03:00:00.000Z')?.toISOString()).toBe('2026-12-14T03:00:00.000Z');
    expect(parseSlotParam('bukan tanggal')).toBeNull();
    expect(parseSlotParam(null)).toBeNull();
  });
});

describe('week helpers', () => {
  it('builds Monday to Sunday around a date, across a month boundary', () => {
    expect(weekDateKeys('2027-01-03')).toEqual([
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
      '2027-01-03',
    ]);
    expect(addDaysToKey('2026-12-31', 1)).toBe('2027-01-01');
  });
});
