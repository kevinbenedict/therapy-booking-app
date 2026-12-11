begin;

-- See 001 for why remote runs switch to postgres.
set local role postgres;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(37);

-- Fixtures. The database may already hold seed data, so assertions filter by these ids.
-- T1, T2: therapists available at slot A. T3: therapist with no availability. C1 to C3: clients.
insert into auth.users (id, email, raw_user_meta_data) values
  ('aaaaaaaa-0000-0000-0000-000000000021', 'm3.therapist1@test.local', '{"name":"M3 Therapist One"}'),
  ('aaaaaaaa-0000-0000-0000-000000000022', 'm3.therapist2@test.local', '{"name":"M3 Therapist Two"}'),
  ('aaaaaaaa-0000-0000-0000-000000000023', 'm3.therapist3@test.local', '{"name":"M3 Therapist Three"}'),
  ('aaaaaaaa-0000-0000-0000-000000000031', 'm3.client1@test.local', '{"name":"M3 Client One"}'),
  ('aaaaaaaa-0000-0000-0000-000000000032', 'm3.client2@test.local', '{"name":"M3 Client Two"}'),
  ('aaaaaaaa-0000-0000-0000-000000000033', 'm3.client3@test.local', '{"name":"M3 Client Three"}');
update public.profiles set role = 'therapist'
  where id in (
    'aaaaaaaa-0000-0000-0000-000000000021',
    'aaaaaaaa-0000-0000-0000-000000000022',
    'aaaaaaaa-0000-0000-0000-000000000023'
  );
insert into public.therapists (id, service_name, price_idr) values
  ('aaaaaaaa-0000-0000-0000-000000000021', 'Service One', 100000),
  ('aaaaaaaa-0000-0000-0000-000000000022', 'Service Two', 200000),
  ('aaaaaaaa-0000-0000-0000-000000000023', 'Service Three', 300000);

-- Slot A: 10:00 WIB, two days from now (WIB). The test never depends on a fixed date.
-- Stored as transaction-local settings so they survive the role switches below.
select set_config(
  'test.slot_a',
  (((((now() at time zone 'Asia/Jakarta')::date + 2) + time '10:00') at time zone 'Asia/Jakarta'))::text,
  true
);
select set_config(
  'test.weekday',
  extract(isodow from current_setting('test.slot_a')::timestamptz at time zone 'Asia/Jakarta')::text,
  true
);
insert into public.availability (therapist_id, weekday, hour) values
  ('aaaaaaaa-0000-0000-0000-000000000021', current_setting('test.weekday')::smallint, 10),
  ('aaaaaaaa-0000-0000-0000-000000000022', current_setting('test.weekday')::smallint, 10);

select is(
  (select relrowsecurity from pg_class where oid = 'public.appointments'::regclass),
  true,
  'RLS is enabled on appointments'
);

-- As client 1: search, then book
set local role postgres;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000031","role":"authenticated"}', true);
set local role authenticated;

select is(
  (select array_agg(id order by id)
   from public.search_available_therapists(current_setting('test.slot_a')::timestamptz)
   where id in ('aaaaaaaa-0000-0000-0000-000000000021', 'aaaaaaaa-0000-0000-0000-000000000022', 'aaaaaaaa-0000-0000-0000-000000000023')),
  array['aaaaaaaa-0000-0000-0000-000000000021', 'aaaaaaaa-0000-0000-0000-000000000022']::uuid[],
  'search lists therapists with that weekday and hour toggled on, and not those without'
);
select is(
  (select proargnames from pg_proc
   where proname = 'search_available_therapists' and pronamespace = 'public'::regnamespace),
  array['p_slot_start', 'id', 'name', 'bio', 'service_name', 'service_description', 'price_idr']::text[],
  'search exposes only therapist profile columns, no appointment or client data'
);
select throws_ok(
  $$select * from public.search_available_therapists(date_trunc('hour', now()) - interval '1 day')$$,
  'P0001',
  'invalid_slot',
  'search rejects a past slot'
);
select throws_ok(
  $$select * from public.search_available_therapists(current_setting('test.slot_a')::timestamptz + interval '30 minutes')$$,
  'P0001',
  'invalid_slot',
  'search rejects a time that is not on the hour'
);
select throws_ok(
  $$select * from public.search_available_therapists(current_setting('test.slot_a')::timestamptz + interval '8 hours')$$,
  'P0001',
  'invalid_slot',
  'search rejects 18:00 WIB'
);

select lives_ok(
  $$select public.book_appointment('aaaaaaaa-0000-0000-0000-000000000021', current_setting('test.slot_a')::timestamptz)$$,
  'a client books a valid slot'
);
select is(
  (select client_id from public.appointments
   where therapist_id = 'aaaaaaaa-0000-0000-0000-000000000021' and slot_start = current_setting('test.slot_a')::timestamptz),
  'aaaaaaaa-0000-0000-0000-000000000031'::uuid,
  'the appointment belongs to the caller'
);
select is(
  (select payment_status from public.appointments
   where therapist_id = 'aaaaaaaa-0000-0000-0000-000000000021' and slot_start = current_setting('test.slot_a')::timestamptz),
  'mock_paid',
  'the server sets payment_status to mock_paid'
);
select is(
  (select array_agg(id)
   from public.search_available_therapists(current_setting('test.slot_a')::timestamptz)
   where id in ('aaaaaaaa-0000-0000-0000-000000000021', 'aaaaaaaa-0000-0000-0000-000000000022')),
  array['aaaaaaaa-0000-0000-0000-000000000022']::uuid[],
  'search excludes a therapist who is already booked at that slot'
);

-- As client 2: failures, then a booking with the other therapist
set local role postgres;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000032","role":"authenticated"}', true);
set local role authenticated;

select throws_ok(
  $$select public.book_appointment('aaaaaaaa-0000-0000-0000-000000000021', current_setting('test.slot_a')::timestamptz)$$,
  'P0001',
  'slot_taken',
  'a second booking of the same therapist and slot returns slot_taken'
);
select throws_ok(
  $$select public.book_appointment('aaaaaaaa-0000-0000-0000-000000000022', date_trunc('hour', now()) - interval '1 day')$$,
  'P0001',
  'invalid_slot',
  'booking a past slot fails'
);
select throws_ok(
  $$select public.book_appointment('aaaaaaaa-0000-0000-0000-000000000022', current_setting('test.slot_a')::timestamptz + interval '30 minutes')$$,
  'P0001',
  'invalid_slot',
  'booking a time that is not on the hour fails'
);
select throws_ok(
  $$select public.book_appointment('aaaaaaaa-0000-0000-0000-000000000022', current_setting('test.slot_a')::timestamptz + interval '8 hours')$$,
  'P0001',
  'invalid_slot',
  'booking 18:00 WIB fails'
);
select throws_ok(
  $$select public.book_appointment('aaaaaaaa-0000-0000-0000-000000000022', current_setting('test.slot_a')::timestamptz - interval '3 hours')$$,
  'P0001',
  'invalid_slot',
  'booking 07:00 WIB fails'
);
select throws_ok(
  $$select public.book_appointment('aaaaaaaa-0000-0000-0000-000000000022', current_setting('test.slot_a')::timestamptz + interval '2 hours')$$,
  'P0001',
  'therapist_unavailable',
  'booking a slot the therapist has not toggled on fails'
);
select throws_ok(
  $$select public.book_appointment('aaaaaaaa-0000-0000-0000-000000000099', current_setting('test.slot_a')::timestamptz)$$,
  'P0001',
  'therapist_unavailable',
  'booking an unknown therapist fails'
);
select lives_ok(
  $$select public.book_appointment('aaaaaaaa-0000-0000-0000-000000000022', current_setting('test.slot_a')::timestamptz)$$,
  'the slot lock is per therapist: another therapist at the same time can still be booked'
);

-- Direct writes fail for clients
select throws_ok(
  $$insert into public.appointments (client_id, therapist_id, slot_start)
    values ('aaaaaaaa-0000-0000-0000-000000000032', 'aaaaaaaa-0000-0000-0000-000000000022', current_setting('test.slot_a')::timestamptz + interval '1 day')$$,
  '42501',
  null,
  'a client cannot insert an appointment directly'
);
select throws_ok(
  $$update public.appointments set completed_at = now() where client_id = 'aaaaaaaa-0000-0000-0000-000000000032'$$,
  '42501',
  null,
  'a client cannot update an appointment'
);
select throws_ok(
  $$delete from public.appointments where client_id = 'aaaaaaaa-0000-0000-0000-000000000032'$$,
  '42501',
  null,
  'a client cannot delete an appointment'
);

-- Appointments RLS: a client sees only their own
select is(
  (select count(*) from public.appointments
   where therapist_id in ('aaaaaaaa-0000-0000-0000-000000000021', 'aaaaaaaa-0000-0000-0000-000000000022')),
  1::bigint,
  'client 2 sees only their own appointment'
);
select is(
  (select count(*) from public.profiles where id = 'aaaaaaaa-0000-0000-0000-000000000031'),
  0::bigint,
  'client 2 cannot read the profile of client 1'
);

-- As client 3 (unrelated)
set local role postgres;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000033","role":"authenticated"}', true);
set local role authenticated;
select is(
  (select count(*) from public.appointments
   where therapist_id in ('aaaaaaaa-0000-0000-0000-000000000021', 'aaaaaaaa-0000-0000-0000-000000000022')),
  0::bigint,
  'an unrelated client sees no appointments'
);

-- As therapist 1
set local role postgres;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000021","role":"authenticated"}', true);
set local role authenticated;
select is(
  (select count(*) from public.appointments
   where therapist_id in ('aaaaaaaa-0000-0000-0000-000000000021', 'aaaaaaaa-0000-0000-0000-000000000022')),
  1::bigint,
  'therapist 1 sees only their own appointment'
);
select is(
  (select count(*) from public.profiles where id = 'aaaaaaaa-0000-0000-0000-000000000031'),
  1::bigint,
  'a therapist reads the profile of a client who booked them'
);
select is(
  (select count(*) from public.profiles where id = 'aaaaaaaa-0000-0000-0000-000000000032'),
  0::bigint,
  'a therapist cannot read the profile of a client who booked someone else'
);
select is(
  (select count(*) from public.profiles where id = 'aaaaaaaa-0000-0000-0000-000000000033'),
  0::bigint,
  'a therapist cannot read the profile of a client with no appointment'
);
select throws_ok(
  $$select public.book_appointment('aaaaaaaa-0000-0000-0000-000000000021', current_setting('test.slot_a')::timestamptz + interval '1 day')$$,
  '42501',
  'forbidden',
  'a therapist cannot book'
);
select throws_ok(
  $$select * from public.search_available_therapists(current_setting('test.slot_a')::timestamptz)$$,
  '42501',
  'forbidden',
  'a therapist cannot search'
);
select throws_ok(
  $$insert into public.appointments (client_id, therapist_id, slot_start)
    values ('aaaaaaaa-0000-0000-0000-000000000031', 'aaaaaaaa-0000-0000-0000-000000000021', current_setting('test.slot_a')::timestamptz + interval '1 day')$$,
  '42501',
  null,
  'a therapist cannot insert an appointment directly'
);
select throws_ok(
  $$update public.appointments set completed_at = now() where therapist_id = 'aaaaaaaa-0000-0000-0000-000000000021'$$,
  '42501',
  null,
  'a therapist cannot update an appointment directly'
);

-- As therapist 3 (unrelated)
set local role postgres;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000023","role":"authenticated"}', true);
set local role authenticated;
select is(
  (select count(*) from public.appointments
   where therapist_id in ('aaaaaaaa-0000-0000-0000-000000000021', 'aaaaaaaa-0000-0000-0000-000000000022')),
  0::bigint,
  'an unrelated therapist sees no appointments'
);

-- As an anonymous visitor
set local role postgres;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
select throws_ok(
  $$select * from public.appointments$$,
  '42501',
  null,
  'anon cannot read appointments'
);
select throws_ok(
  $$select * from public.search_available_therapists(current_setting('test.slot_a')::timestamptz)$$,
  '42501',
  null,
  'anon cannot call search'
);
select throws_ok(
  $$select public.book_appointment('aaaaaaaa-0000-0000-0000-000000000021', current_setting('test.slot_a')::timestamptz + interval '1 day')$$,
  '42501',
  null,
  'anon cannot call book_appointment'
);

-- Both bookings exist and nothing else was written
set local role postgres;
select is(
  (select count(*) from public.appointments
   where therapist_id in ('aaaaaaaa-0000-0000-0000-000000000021', 'aaaaaaaa-0000-0000-0000-000000000022')),
  2::bigint,
  'exactly the two valid bookings were stored'
);

select * from finish();
rollback;
