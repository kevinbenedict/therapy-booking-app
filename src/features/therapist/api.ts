import { supabase } from '@/lib/supabase';
import { parseSlotKey, slotKey, type Slot } from '@/lib/slots';

// RLS limits every call here to the signed-in therapist's own rows.

export type TherapistDetails = {
  bio: string;
  serviceName: string;
  serviceDescription: string;
  priceIdr: number;
};

/** Null when this account has no therapist row yet. Throws when loading fails. */
export async function fetchTherapist(userId: string): Promise<TherapistDetails | null> {
  const { data, error } = await supabase
    .from('therapists')
    .select('bio, service_name, service_description, price_idr')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return {
    bio: data.bio,
    serviceName: data.service_name,
    serviceDescription: data.service_description,
    priceIdr: data.price_idr,
  };
}

export async function updateTherapist(userId: string, details: TherapistDetails): Promise<boolean> {
  try {
    const { data, error } = await supabase
      .from('therapists')
      .update({
        bio: details.bio,
        service_name: details.serviceName,
        service_description: details.serviceDescription,
        price_idr: details.priceIdr,
      })
      .eq('id', userId)
      .select('id');
    // RLS hides rows silently, so "no error" is not enough.
    return !error && data.length === 1;
  } catch {
    return false;
  }
}

export async function fetchAvailability(userId: string): Promise<Set<string>> {
  const { data, error } = await supabase
    .from('availability')
    .select('weekday, hour')
    .eq('therapist_id', userId);
  if (error) throw error;
  return new Set((data as Slot[]).map(slotKey));
}

/** Both steps are safe to repeat, so a failed save can simply be retried. */
export async function saveAvailability(
  userId: string,
  added: string[],
  removed: string[],
): Promise<boolean> {
  try {
    if (added.length > 0) {
      const rows = added.map((key) => ({ therapist_id: userId, ...parseSlotKey(key) }));
      const { error } = await supabase.from('availability').upsert(rows, { ignoreDuplicates: true });
      if (error) return false;
    }
    if (removed.length > 0) {
      const filter = removed
        .map(parseSlotKey)
        .map(({ weekday, hour }) => `and(weekday.eq.${weekday},hour.eq.${hour})`)
        .join(',');
      const { error } = await supabase
        .from('availability')
        .delete()
        .eq('therapist_id', userId)
        .or(filter);
      if (error) return false;
    }
    return true;
  } catch {
    return false;
  }
}
