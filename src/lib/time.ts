// Time utils (spec 6.1). Everything is stored as UTC; slots and display use WIB (Asia/Jakarta, UTC+7).
import { format, parse } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { formatInTimeZone, fromZonedTime } from 'date-fns-tz';
import { SLOT_HOURS, WEEKDAYS } from './slots';

export const WIB = 'Asia/Jakarta';

export type DaySlot = { hour: number; start: Date };

/** Calendar date in WIB as `yyyy-MM-dd`. */
export function wibDateKey(instant: Date): string {
  return formatInTimeZone(instant, WIB, 'yyyy-MM-dd');
}

/** UTC instant at which `hour`:00 WIB starts on the WIB date `dateKey` (`yyyy-MM-dd`). */
export function slotStartUtc(dateKey: string, hour: number): Date {
  return fromZonedTime(`${dateKey}T${String(hour).padStart(2, '0')}:00:00`, WIB);
}

/** The 10 bookable slots (08:00 to 17:00 WIB starts) of a WIB date. */
export function buildDaySlots(dateKey: string): DaySlot[] {
  return SLOT_HOURS.map((hour) => ({ hour, start: slotStartUtc(dateKey, hour) }));
}

/** ISO weekday in WIB: 1 = Monday ... 7 = Sunday. */
export function isoWeekday(instant: Date): number {
  return Number(formatInTimeZone(instant, WIB, 'i'));
}

/** Start hour in WIB (0 to 23). */
export function wibHour(instant: Date): number {
  return Number(formatInTimeZone(instant, WIB, 'H'));
}

/** A slot can be booked only while it has not started yet. */
export function isSlotInFuture(start: Date, now: Date): boolean {
  return start.getTime() > now.getTime();
}

/** Today in WIB, or tomorrow once today's last slot (17:00) has already started. */
export function firstBookableDateKey(now: Date): string {
  const today = wibDateKey(now);
  const lastStart = slotStartUtc(today, SLOT_HOURS[SLOT_HOURS.length - 1] ?? 17);
  if (isSlotInFuture(lastStart, now)) return today;
  return wibDateKey(new Date(lastStart.getTime() + 24 * 60 * 60 * 1000));
}

/** Date picker value (a local calendar day) to a `yyyy-MM-dd` key. */
export function calendarDateToKey(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

/** `yyyy-MM-dd` key to a local calendar day for the date picker. */
export function keyToCalendarDate(dateKey: string): Date {
  return parse(dateKey, 'yyyy-MM-dd', new Date(2000, 0, 1));
}

/** Reads a slot from a URL parameter. Null when missing or not a valid date. */
export function parseSlotParam(value: string | null): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function addDaysToKey(dateKey: string, days: number): string {
  return wibDateKey(new Date(slotStartUtc(dateKey, 12).getTime() + days * 24 * 60 * 60 * 1000));
}

/** The 7 date keys (Monday to Sunday) of the week that contains `dateKey`. */
export function weekDateKeys(dateKey: string): string[] {
  const monday = addDaysToKey(dateKey, 1 - isoWeekday(slotStartUtc(dateKey, 12)));
  return WEEKDAYS.map((weekday) => addDaysToKey(monday, weekday - 1));
}

// Display (id-ID, WIB, 24-hour).

export function formatWibShortDate(instant: Date): string {
  return formatInTimeZone(instant, WIB, 'd MMM', { locale: idLocale });
}

export function formatWibDate(instant: Date): string {
  return formatInTimeZone(instant, WIB, 'EEEE, d MMMM yyyy', { locale: idLocale });
}

export function formatWibTime(instant: Date): string {
  return formatInTimeZone(instant, WIB, 'HH:mm');
}

/** For example `10:00–11:00`. Every appointment lasts exactly one hour. */
export function formatSlotRange(start: Date): string {
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  return `${formatWibTime(start)}–${formatWibTime(end)}`;
}
