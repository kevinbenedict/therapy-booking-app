// Planned demo appointments (pure, no database access): past completed sessions with notes and
// upcoming bookings. Dates are relative to the seed day (WIB) and always land on a slot that the
// therapist has toggled on in seed-data.ts.
import { therapists, type SeedTherapist } from './seed-data.ts';

export type PlannedAppointment = {
  clientEmail: string;
  therapistEmail: string;
  /** Days relative to the seed day in WIB: negative = past (completed), positive = upcoming. */
  dayOffset: number;
  /** Past appointments only. */
  notes: string | null;
};

// Past appointments use different therapists (3, 7, 14 and 21 days ago). The main demo
// therapist (terapis1) has two upcoming bookings, later than the recommended demo slot
// (tomorrow 10:00), so "next appointment" in the demo clock reaches the new booking first.
export const plan: PlannedAppointment[] = [
  {
    clientEmail: 'klien1@demo.test',
    therapistEmail: 'terapis1@demo.test',
    dayOffset: -3,
    notes:
      'Keluhan: pegal dan tegang di punggung atas setelah bekerja berjam-jam di depan komputer. Dilakukan totok punggung dengan tekanan sedang pada area bahu dan tulang belikat. Klien merasa lebih ringan setelah sesi. Disarankan peregangan ringan setiap satu jam dan minum air putih yang cukup.',
  },
  {
    clientEmail: 'klien2@demo.test',
    therapistEmail: 'terapis2@demo.test',
    dayOffset: -7,
    notes:
      'Klien mengeluh nyeri pinggang bagian bawah sejak akhir pekan. Totok difokuskan pada sepanjang tulang belakang bagian bawah dan pinggul. Nyeri berkurang dari skala 6 menjadi 3. Disarankan kompres hangat 15 menit malam ini dan hindari mengangkat beban berat selama dua hari.',
  },
  {
    clientEmail: 'klien1@demo.test',
    therapistEmail: 'terapis4@demo.test',
    dayOffset: -14,
    notes:
      'Sesi lanjutan untuk leher dan bahu yang kaku. Aliran darah di area bahu terasa lebih lancar dan rentang gerak leher membaik. Klien disarankan mengatur posisi layar sejajar mata dan melakukan peregangan leher dua kali sehari. Sesi berikutnya dapat dijadwalkan dua minggu lagi.',
  },
  {
    clientEmail: 'klien3@demo.test',
    therapistEmail: 'terapis1@demo.test',
    dayOffset: -21,
    notes:
      'Sesi pertama. Klien sering sulit tidur dan merasa punggung tegang. Dilakukan totok punggung dengan tekanan ringan hingga sedang dan teknik pernapasan perlahan. Klien tampak lebih rileks di akhir sesi. Disarankan mengurangi kafein sore hari dan mencoba mandi air hangat sebelum tidur.',
  },
  { clientEmail: 'klien2@demo.test', therapistEmail: 'terapis1@demo.test', dayOffset: 2, notes: null },
  { clientEmail: 'klien1@demo.test', therapistEmail: 'terapis2@demo.test', dayOffset: 3, notes: null },
  { clientEmail: 'klien3@demo.test', therapistEmail: 'terapis1@demo.test', dayOffset: 4, notes: null },
];

const WIB_OFFSET_HOURS = 7;
const SESSION_MS = 60 * 60 * 1000;

/** The calendar date in WIB for `now`, as UTC midnight of that date. */
function wibDay(now: Date): number {
  const shifted = new Date(now.getTime() + WIB_OFFSET_HOURS * SESSION_MS);
  return Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate());
}

/** First toggled-on hour of the therapist on that day; upcoming bookings skip 10:00 (demo slot). */
function pickHour(therapist: SeedTherapist, weekday: number, avoid: number[]): number {
  const hours = therapist.slots
    .filter((slot) => slot.weekday === weekday && !avoid.includes(slot.hour))
    .map((slot) => slot.hour)
    .sort((a, b) => a - b);
  const hour = hours[0];
  if (hour === undefined) throw new Error(`${therapist.email} has no slot on weekday ${weekday}`);
  return hour;
}

export type ResolvedAppointment = PlannedAppointment & {
  slotStart: Date;
  completedAt: Date | null;
};

export function resolvePlan(now: Date): ResolvedAppointment[] {
  const today = wibDay(now);
  return plan.map((item) => {
    const therapist = therapists.find((t) => t.email === item.therapistEmail);
    if (!therapist) throw new Error(`Unknown therapist ${item.therapistEmail}`);
    const day = new Date(today + item.dayOffset * 24 * SESSION_MS);
    const weekday = day.getUTCDay() === 0 ? 7 : day.getUTCDay();
    const hour = pickHour(therapist, weekday, item.notes === null ? [10] : []);
    const slotStart = new Date(
      Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), hour - WIB_OFFSET_HOURS),
    );
    // Past sessions were completed ten minutes after the hour ended.
    const completedAt = item.notes === null ? null : new Date(slotStart.getTime() + SESSION_MS + 10 * 60_000);
    return { ...item, slotStart, completedAt };
  });
}
