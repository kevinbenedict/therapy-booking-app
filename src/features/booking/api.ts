import { supabase } from '@/lib/supabase';
import { mapBookingError, type BookingErrorKind } from './errors';

// The database enforces every rule; these calls only report what it answered.

export type TherapistOption = {
  id: string;
  name: string;
  bio: string;
  serviceName: string;
  serviceDescription: string;
  priceIdr: number;
};

export type SearchResult =
  { ok: true; therapists: TherapistOption[] } | { ok: false; kind: BookingErrorKind };

export type BookResult = { ok: true; appointmentId: string } | { ok: false; kind: BookingErrorKind };

export type AppointmentSummary = { id: string; therapistId: string; slotStart: Date };

export async function searchTherapists(slotStart: Date): Promise<SearchResult> {
  try {
    const { data, error } = await supabase.rpc('search_available_therapists', {
      p_slot_start: slotStart.toISOString(),
    });
    if (error) return { ok: false, kind: mapBookingError(error) };
    const rows = (data ?? []) as Record<string, unknown>[];
    return {
      ok: true,
      therapists: rows.map((row) => ({
        id: String(row.id),
        name: String(row.name),
        bio: String(row.bio),
        serviceName: String(row.service_name),
        serviceDescription: String(row.service_description),
        priceIdr: Number(row.price_idr),
      })),
    };
  } catch {
    return { ok: false, kind: 'generic' };
  }
}

export async function bookAppointment(therapistId: string, slotStart: Date): Promise<BookResult> {
  try {
    const { data, error } = await supabase.rpc('book_appointment', {
      p_therapist_id: therapistId,
      p_slot_start: slotStart.toISOString(),
    });
    if (error) return { ok: false, kind: mapBookingError(error) };
    const appointmentId = (data as { id?: unknown } | null)?.id;
    if (typeof appointmentId !== 'string') return { ok: false, kind: 'generic' };
    return { ok: true, appointmentId };
  } catch {
    return { ok: false, kind: 'generic' };
  }
}

/** Name, service and price of one therapist, read from the database (never from the URL). */
export async function fetchTherapistOption(therapistId: string): Promise<TherapistOption | null> {
  const [therapist, profile] = await Promise.all([
    supabase
      .from('therapists')
      .select('bio, service_name, service_description, price_idr')
      .eq('id', therapistId)
      .maybeSingle(),
    supabase.from('profiles').select('name').eq('id', therapistId).maybeSingle(),
  ]);
  if (therapist.error) throw therapist.error;
  if (profile.error) throw profile.error;
  if (!therapist.data || !profile.data) return null;
  return {
    id: therapistId,
    name: profile.data.name,
    bio: therapist.data.bio,
    serviceName: therapist.data.service_name,
    serviceDescription: therapist.data.service_description,
    priceIdr: therapist.data.price_idr,
  };
}

/** Null when the appointment does not exist or is not the caller's (RLS hides it). */
export async function fetchAppointment(appointmentId: string): Promise<AppointmentSummary | null> {
  const { data, error } = await supabase
    .from('appointments')
    .select('id, therapist_id, slot_start')
    .eq('id', appointmentId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return { id: data.id, therapistId: data.therapist_id, slotStart: new Date(data.slot_start) };
}
