// Weekly slot grid (spec 6.1): ISO weekdays and WIB start hours.
export const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const;
export const SLOT_HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17] as const;

export type Slot = { weekday: number; hour: number };

export function slotKey({ weekday, hour }: Slot): string {
  return `${weekday}-${hour}`;
}

export function parseSlotKey(key: string): Slot {
  const [weekday, hour] = key.split('-').map(Number);
  return { weekday: weekday ?? 0, hour: hour ?? 0 };
}

export function formatHour(hour: number): string {
  return `${String(hour).padStart(2, '0')}:00`;
}
