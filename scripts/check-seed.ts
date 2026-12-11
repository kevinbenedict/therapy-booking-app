// Re-run safety check: `npm run seed:check` (needs .env.local and applied migrations).
// Runs the seed twice and fails if any count differs from the plan, i.e. if re-seeding duplicates.
import { createClient } from '@supabase/supabase-js';
import { execFileSync } from 'node:child_process';
import { resolvePlan } from './seed-appointments.ts';
import { clients, therapists } from './seed-data.ts';

const url = process.env.VITE_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) throw new Error('Set VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local');
const supabase = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

async function counts() {
  const { data, error } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (error) throw new Error(error.message);
  const demo = new Map(
    data.users.filter((u) => u.email?.endsWith('@demo.test')).map((u) => [u.email ?? '', u.id]),
  );
  const therapistIds = therapists.map((t) => demo.get(t.email) ?? '');
  const count = async (table: string, column?: string) => {
    const query = supabase.from(table).select('*', { count: 'exact', head: true });
    const { count: n, error: e } = await (column ? query.in(column, therapistIds) : query);
    if (e) throw new Error(`${table}: ${e.message}`);
    return n ?? 0;
  };
  return {
    demoUsers: demo.size,
    therapists: await count('therapists'),
    availability: await count('availability', 'therapist_id'),
    appointments: await count('appointments', 'therapist_id'),
    notes: (await supabase.from('session_notes').select('*', { count: 'exact', head: true })).count ?? 0,
  };
}

const runSeed = () =>
  execFileSync(process.execPath, ['--experimental-strip-types', '--env-file=.env.local', 'scripts/seed.ts'], {
    stdio: 'ignore',
  });

runSeed();
const first = await counts();
runSeed();
const second = await counts();

const planned = resolvePlan(new Date());
const expected = {
  demoUsers: therapists.length + clients.length,
  therapists: therapists.length,
  availability: therapists.reduce((sum, t) => sum + t.slots.length, 0),
  appointments: planned.length,
  notes: planned.filter((p) => p.notes).length,
};
console.log({ expected, first, second });
if (JSON.stringify(first) !== JSON.stringify(expected) || JSON.stringify(second) !== JSON.stringify(expected)) {
  console.error('FAIL: re-running the seed changed or duplicated data.');
  process.exit(1);
}
console.log('OK: re-running the seed creates no duplicates.');
