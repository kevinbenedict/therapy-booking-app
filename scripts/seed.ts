// Idempotent demo seed, run locally by the owner: `npm run seed`.
// Uses the secret (service role) key from the environment. Never import this from src/.
// Re-running resets the demo accounts' passwords, therapist profiles and availability, and
// replaces ALL appointments of the demo therapists (including leftovers from tests and demos)
// with the planned ones, so it doubles as demo recovery.
import { createClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';
import { resolvePlan } from './seed-appointments.ts';
import { clients, DEMO_PASSWORD, therapists } from './seed-data.ts';

const url = process.env.VITE_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  throw new Error('Set VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local');
}

const supabase = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function check(step: string, error: { message: string } | null): void {
  if (error) throw new Error(`${step}: ${error.message}`);
}

async function existingUserIds(): Promise<Map<string, string>> {
  const ids = new Map<string, string>();
  const perPage = 200;
  for (let page = 1; ; page += 1) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage });
    check('list users', error);
    for (const user of data.users) if (user.email) ids.set(user.email, user.id);
    if (data.users.length < perPage) return ids;
  }
}

async function ensureUser(
  known: Map<string, string>,
  account: { email: string; name: string },
  role: 'client' | 'therapist',
): Promise<string> {
  const attributes = {
    password: DEMO_PASSWORD,
    email_confirm: true,
    user_metadata: { name: account.name },
  };
  let userId = known.get(account.email);
  if (userId) {
    const { error } = await supabase.auth.admin.updateUserById(userId, attributes);
    check(`update ${account.email}`, error);
  } else {
    const { data, error } = await supabase.auth.admin.createUser({
      email: account.email,
      ...attributes,
    });
    check(`create ${account.email}`, error);
    userId = data.user?.id;
  }
  if (!userId) throw new Error(`No user id for ${account.email}`);

  // The sign-up trigger always creates a client, so the role is set here.
  const { error } = await supabase
    .from('profiles')
    .update({ role, name: account.name })
    .eq('id', userId);
  check(`profile ${account.email}`, error);
  return userId;
}

const known = await existingUserIds();
const userIds = new Map<string, string>();

for (const therapist of therapists) {
  const id = await ensureUser(known, therapist, 'therapist');
  userIds.set(therapist.email, id);

  const { error: therapistError } = await supabase.from('therapists').upsert({
    id,
    bio: therapist.bio,
    service_name: therapist.serviceName,
    service_description: therapist.serviceDescription,
    price_idr: therapist.priceIdr,
  });
  check(`therapist ${therapist.email}`, therapistError);

  const { error: clearError } = await supabase.from('availability').delete().eq('therapist_id', id);
  check(`clear availability ${therapist.email}`, clearError);
  const { error: slotError } = await supabase
    .from('availability')
    .insert(therapist.slots.map((slot) => ({ therapist_id: id, ...slot })));
  check(`availability ${therapist.email}`, slotError);
  console.log(`Therapist ready: ${therapist.email}`);
}

for (const client of clients) {
  userIds.set(client.email, await ensureUser(known, client, 'client'));
  console.log(`Client ready: ${client.email}`);
}

// Appointments: clear the demo therapists' rows (notes cascade), then insert the plan.
const therapistIds = therapists.map((t) => userIds.get(t.email) ?? '');
const { error: wipeError } = await supabase.from('appointments').delete().in('therapist_id', therapistIds);
check('clear appointments', wipeError);

const rows = resolvePlan(new Date()).map((item) => ({
  id: randomUUID(),
  client_id: userIds.get(item.clientEmail) ?? '',
  therapist_id: userIds.get(item.therapistEmail) ?? '',
  slot_start: item.slotStart.toISOString(),
  completed_at: item.completedAt?.toISOString() ?? null,
  notes: item.notes,
}));
const { error: appointmentError } = await supabase
  .from('appointments')
  .insert(rows.map(({ notes: _notes, ...row }) => row));
check('appointments', appointmentError);

const { error: notesError } = await supabase.from('session_notes').insert(
  rows.flatMap((row) =>
    row.notes && row.completed_at
      ? [{ appointment_id: row.id, notes: row.notes, saved_at: row.completed_at }]
      : [],
  ),
);
check('session notes', notesError);
console.log(`Appointments ready: ${rows.length} (${rows.filter((r) => r.notes).length} completed)`);
