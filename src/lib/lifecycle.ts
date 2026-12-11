// Appointment lifecycle (spec 6.3). Only "booked" and completed_at are stored; the rest is derived.

export type AppointmentState = 'booked' | 'ongoing' | 'awaiting' | 'completed';

const SLOT_MS = 60 * 60 * 1000;

export function getAppointmentState(
  appointment: { slotStart: Date; completedAt: Date | null },
  now: Date,
): AppointmentState {
  if (appointment.completedAt) return 'completed';
  const start = appointment.slotStart.getTime();
  if (now.getTime() < start) return 'booked';
  return now.getTime() < start + SLOT_MS ? 'ongoing' : 'awaiting';
}

/** The therapist may complete a session once it has started (UI rule only, spec 6.4). */
export function canComplete(state: AppointmentState): boolean {
  return state === 'ongoing' || state === 'awaiting';
}
