begin;

-- See 001 for why remote runs switch to postgres.
set local role postgres;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(25);

-- Fixtures. The database may already hold seed data, so assertions filter by these ids.
insert into auth.users (id, email, raw_user_meta_data) values
  ('bbbbbbbb-0000-0000-0000-000000000021', 'm4.therapist1@test.local', '{"name":"M4 Therapist One"}'),
  ('bbbbbbbb-0000-0000-0000-000000000022', 'm4.therapist2@test.local', '{"name":"M4 Therapist Two"}'),
  ('bbbbbbbb-0000-0000-0000-000000000031', 'm4.client1@test.local', '{"name":"M4 Client One"}'),
  ('bbbbbbbb-0000-0000-0000-000000000032', 'm4.client2@test.local', '{"name":"M4 Client Two"}');
update public.profiles set role = 'therapist'
  where id in ('bbbbbbbb-0000-0000-0000-000000000021', 'bbbbbbbb-0000-0000-0000-000000000022');
insert into public.therapists (id, service_name, price_idr) values
  ('bbbbbbbb-0000-0000-0000-000000000021', 'Service One', 100000),
  ('bbbbbbbb-0000-0000-0000-000000000022', 'Service Two', 200000);
-- A1: past. A2: future (the server does not check the time). Both client 1 with therapist 1.
insert into public.appointments (id, client_id, therapist_id, slot_start) values
  ('cccccccc-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000031',
   'bbbbbbbb-0000-0000-0000-000000000021', date_trunc('hour', now()) - interval '2 days'),
  ('cccccccc-0000-0000-0000-000000000002', 'bbbbbbbb-0000-0000-0000-000000000031',
   'bbbbbbbb-0000-0000-0000-000000000021', date_trunc('hour', now()) + interval '2 days');

select is(
  (select relrowsecurity from pg_class where oid = 'public.session_notes'::regclass),
  true,
  'RLS is enabled on session_notes'
);
select is(
  (select count(*) from pg_publication_tables
   where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'appointments'),
  1::bigint,
  'Realtime is enabled on appointments'
);
select ok(
  (select prosecdef and proconfig @> array['search_path=public'] from pg_proc
   where oid = 'public.complete_appointment(uuid, text)'::regprocedure),
  'complete_appointment is security definer with a fixed search_path'
);

-- As client 1
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000031","role":"authenticated"}', true);
set local role authenticated;
select throws_ok(
  $$select public.complete_appointment('cccccccc-0000-0000-0000-000000000001', 'Catatan')$$,
  '42501', 'forbidden',
  'a client cannot complete an appointment'
);
select throws_ok(
  $$insert into public.session_notes (appointment_id, notes)
    values ('cccccccc-0000-0000-0000-000000000001', 'Catatan')$$,
  '42501', null,
  'a client cannot insert notes directly'
);

-- As therapist 2 (not the therapist of A1)
set local role postgres;
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000022","role":"authenticated"}', true);
set local role authenticated;
select throws_ok(
  $$select public.complete_appointment('cccccccc-0000-0000-0000-000000000001', 'Catatan')$$,
  '42501', 'forbidden',
  'another therapist cannot complete the appointment'
);

-- As therapist 1
set local role postgres;
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000021","role":"authenticated"}', true);
set local role authenticated;
select throws_ok(
  $$select public.complete_appointment('cccccccc-0000-0000-0000-000000000001', E'  \n\t ')$$,
  'P0001', 'empty_notes',
  'blank notes are rejected'
);
select throws_ok(
  $$select public.complete_appointment('cccccccc-0000-0000-0000-000000000001', null)$$,
  'P0001', 'empty_notes',
  'missing notes are rejected'
);
select is(
  (select completed_at from public.appointments where id = 'cccccccc-0000-0000-0000-000000000001'),
  null,
  'a rejected completion leaves the appointment open'
);
select lives_ok(
  $$select public.complete_appointment('cccccccc-0000-0000-0000-000000000001', E'  Catatan sesi \n')$$,
  'the owning therapist completes the appointment'
);
select isnt(
  (select completed_at from public.appointments where id = 'cccccccc-0000-0000-0000-000000000001'),
  null,
  'completed_at is set'
);
select is(
  (select notes from public.session_notes where appointment_id = 'cccccccc-0000-0000-0000-000000000001'),
  'Catatan sesi',
  'the note is stored, trimmed, and readable by the therapist'
);
select throws_ok(
  $$select public.complete_appointment('cccccccc-0000-0000-0000-000000000001', 'Lagi')$$,
  'P0001', 'already_completed',
  'an appointment cannot be completed twice'
);
select throws_ok(
  $$insert into public.session_notes (appointment_id, notes)
    values ('cccccccc-0000-0000-0000-000000000002', 'Catatan')$$,
  '42501', null,
  'a therapist cannot insert notes directly'
);
select throws_ok(
  $$update public.session_notes set notes = 'Diubah'
    where appointment_id = 'cccccccc-0000-0000-0000-000000000001'$$,
  '42501', null,
  'a therapist cannot edit notes'
);
select throws_ok(
  $$delete from public.session_notes where appointment_id = 'cccccccc-0000-0000-0000-000000000001'$$,
  '42501', null,
  'a therapist cannot delete notes'
);

-- As client 1
set local role postgres;
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000031","role":"authenticated"}', true);
set local role authenticated;
select is(
  (select count(*) from public.session_notes where appointment_id = 'cccccccc-0000-0000-0000-000000000001'),
  1::bigint,
  'the client of the appointment reads the note'
);
select throws_ok(
  $$update public.session_notes set notes = 'Diubah'
    where appointment_id = 'cccccccc-0000-0000-0000-000000000001'$$,
  '42501', null,
  'a client cannot edit notes'
);

-- Unrelated users
set local role postgres;
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000032","role":"authenticated"}', true);
set local role authenticated;
select is(
  (select count(*) from public.session_notes where appointment_id = 'cccccccc-0000-0000-0000-000000000001'),
  0::bigint,
  'an unrelated client sees no notes'
);
set local role postgres;
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000022","role":"authenticated"}', true);
set local role authenticated;
select is(
  (select count(*) from public.session_notes where appointment_id = 'cccccccc-0000-0000-0000-000000000001'),
  0::bigint,
  'an unrelated therapist sees no notes'
);

-- Atomicity: if the note cannot be inserted, completed_at is not set either.
set local role postgres;
insert into public.session_notes (appointment_id, notes)
  values ('cccccccc-0000-0000-0000-000000000002', 'Sudah ada');
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000021","role":"authenticated"}', true);
set local role authenticated;
select throws_ok(
  $$select public.complete_appointment('cccccccc-0000-0000-0000-000000000002', 'Catatan')$$,
  '23505', null,
  'completion fails when the note cannot be inserted'
);
select is(
  (select completed_at from public.appointments where id = 'cccccccc-0000-0000-0000-000000000002'),
  null,
  'and the appointment stays open'
);

-- As an anonymous visitor
set local role postgres;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
select throws_ok(
  $$select * from public.session_notes$$,
  '42501', null,
  'anon cannot read notes'
);
select throws_ok(
  $$select public.complete_appointment('cccccccc-0000-0000-0000-000000000002', 'Catatan')$$,
  '42501', null,
  'anon cannot call complete_appointment'
);

set local role postgres;
select is(
  (select count(*) from public.session_notes
   where appointment_id in ('cccccccc-0000-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000002')),
  2::bigint,
  'only the completion note and the fixture note exist'
);

select * from finish();
rollback;
