import { supabase } from '@/lib/supabase';
import { mapCompletionError, type CompletionErrorKind } from './errors';

// RLS limits every read to the caller's own appointments. The only write is complete_appointment.

export type Appointment = {
  id: string;
  slotStart: Date;
  completedAt: Date | null;
  clientName: string;
  therapistName: string;
  serviceName: string;
  notes: string | null;
};

export type OwnerColumn = 'client_id' | 'therapist_id';

const COLUMNS = `
  id, slot_start, completed_at,
  client:profiles!appointments_client_id_fkey(name),
  therapist:therapists!appointments_therapist_id_fkey(
    service_name,
    profile:profiles!therapists_id_fkey(name)
  ),
  session_notes(notes)
`;

type Row = {
  id: string;
  slot_start: string;
  completed_at: string | null;
  client: { name: string } | null;
  therapist: { service_name: string; profile: { name: string } | null } | null;
  // One-to-one, so PostgREST returns an object; an array is accepted to be safe.
  session_notes: { notes: string } | { notes: string }[] | null;
};

function toAppointment(row: Row): Appointment {
  const note = Array.isArray(row.session_notes) ? row.session_notes[0] : row.session_notes;
  return {
    id: row.id,
    slotStart: new Date(row.slot_start),
    completedAt: row.completed_at ? new Date(row.completed_at) : null,
    clientName: row.client?.name ?? '',
    therapistName: row.therapist?.profile?.name ?? '',
    serviceName: row.therapist?.service_name ?? '',
    notes: note?.notes ?? null,
  };
}

/** Oldest first. Throws when loading fails. */
export async function fetchAppointments(
  column: OwnerColumn,
  userId: string,
): Promise<Appointment[]> {
  const { data, error } = await supabase
    .from('appointments')
    .select(COLUMNS)
    .eq(column, userId)
    .order('slot_start');
  if (error) throw error;
  return (data as unknown as Row[]).map(toAppointment);
}

/** Null when it does not exist or is not this therapist's. */
export async function fetchTherapistAppointment(
  appointmentId: string,
  therapistId: string,
): Promise<Appointment | null> {
  const { data, error } = await supabase
    .from('appointments')
    .select(COLUMNS)
    .eq('id', appointmentId)
    .eq('therapist_id', therapistId)
    .maybeSingle();
  if (error) throw error;
  return data ? toAppointment(data as unknown as Row) : null;
}

/** Start of the caller's next open appointment after `after`, for the demo clock. */
export async function fetchNextSlotStart(after: Date): Promise<Date | null> {
  const { data, error } = await supabase
    .from('appointments')
    .select('slot_start')
    .is('completed_at', null)
    .gt('slot_start', after.toISOString())
    .order('slot_start')
    .limit(1);
  if (error) throw error;
  const first = data[0];
  return first ? new Date(first.slot_start) : null;
}

export async function completeAppointment(
  appointmentId: string,
  notes: string,
): Promise<{ ok: true } | { ok: false; kind: CompletionErrorKind }> {
  try {
    const { error } = await supabase.rpc('complete_appointment', {
      p_appointment_id: appointmentId,
      p_notes: notes,
    });
    return error ? { ok: false, kind: mapCompletionError(error) } : { ok: true };
  } catch {
    return { ok: false, kind: 'generic' };
  }
}

let channelCount = 0;

/** Realtime changes on the caller's appointments. Returns the unsubscribe function. */
export function subscribeToAppointments(options: {
  column: OwnerColumn;
  userId: string;
  event: 'INSERT' | 'UPDATE';
  onEvent: () => void;
  onReady: () => void;
}): () => void {
  // A unique topic: StrictMode mounts twice and a channel cannot be re-subscribed.
  channelCount += 1;
  const channel = supabase
    .channel(`appointments-${channelCount}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'appointments',
        filter: `${options.column}=eq.${options.userId}`,
      },
      (payload) => {
        if (payload.eventType === options.event) options.onEvent();
      },
    )
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') options.onReady();
    });
  return () => {
    void supabase.removeChannel(channel);
  };
}
