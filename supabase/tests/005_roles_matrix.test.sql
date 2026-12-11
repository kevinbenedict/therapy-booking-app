begin;

-- See 001 for why remote runs switch to postgres.
set local role postgres;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(57);

-- M6: one assertion per cell of the roles matrix (spec section 5), for client, therapist and anon.
-- Fixtures: C1 and C2 clients, T1 and T2 therapists.
--   A1: C1 with T1, completed in the past, with notes.
--   A3: C2 with T2, upcoming, not completed.
--   The booked appointment (C1 with T1 at slot S) is created by book_appointment during the test.
insert into auth.users (id, email, raw_user_meta_data) values
  ('dddddddd-0000-0000-0000-000000000031', 'm6.client1@test.local', '{"name":"M6 Client One"}'),
  ('dddddddd-0000-0000-0000-000000000032', 'm6.client2@test.local', '{"name":"M6 Client Two"}'),
  ('dddddddd-0000-0000-0000-000000000021', 'm6.therapist1@test.local', '{"name":"M6 Therapist One"}'),
  ('dddddddd-0000-0000-0000-000000000022', 'm6.therapist2@test.local', '{"name":"M6 Therapist Two"}'),
  ('dddddddd-0000-0000-0000-000000000099', 'm6.sneaky@test.local', '{"name":"M6 Sneaky","role":"therapist"}');
update public.profiles set role = 'therapist'
  where id in ('dddddddd-0000-0000-0000-000000000021', 'dddddddd-0000-0000-0000-000000000022');
insert into public.therapists (id, service_name, price_idr) values
  ('dddddddd-0000-0000-0000-000000000021', 'Service One', 100000),
  ('dddddddd-0000-0000-0000-000000000022', 'Service Two', 200000);

-- Slot S: 10:00 WIB, three days from now (WIB). Transaction-local so it survives role switches.
select set_config(
  'test.slot',
  (((((now() at time zone 'Asia/Jakarta')::date + 3) + time '10:00') at time zone 'Asia/Jakarta'))::text,
  true
);
select set_config(
  'test.weekday',
  extract(isodow from current_setting('test.slot')::timestamptz at time zone 'Asia/Jakarta')::text,
  true
);
insert into public.availability (therapist_id, weekday, hour) values
  ('dddddddd-0000-0000-0000-000000000021', current_setting('test.weekday')::smallint, 10);

insert into public.appointments (id, client_id, therapist_id, slot_start, completed_at) values
  ('eeeeeeee-0000-0000-0000-000000000001', 'dddddddd-0000-0000-0000-000000000031',
   'dddddddd-0000-0000-0000-000000000021', date_trunc('hour', now()) - interval '5 days',
   date_trunc('hour', now()) - interval '5 days' + interval '1 hour');
insert into public.session_notes (appointment_id, notes) values
  ('eeeeeeee-0000-0000-0000-000000000001', 'Catatan sesi lama.');
insert into public.appointments (id, client_id, therapist_id, slot_start) values
  ('eeeeeeee-0000-0000-0000-000000000003', 'dddddddd-0000-0000-0000-000000000032',
   'dddddddd-0000-0000-0000-000000000022', date_trunc('hour', now()) + interval '4 days');

-- ROW 1: sign up (always becomes client). Sign-up is performed by the Auth service, so the
-- trigger is the only path; anon cannot write profiles itself.
select is(
  (select role::text from public.profiles where id = 'dddddddd-0000-0000-0000-000000000099'),
  'client',
  'row 1, client: sign-up creates a client even when metadata asks for therapist'
);
-- Row 1, therapist: n/a (therapists are never created by sign-up; covered by the assertion above).

-- ============ CLIENT C1 ============
set local role postgres;
select set_config('request.jwt.claims', '{"sub":"dddddddd-0000-0000-0000-000000000031","role":"authenticated"}', true);
set local role authenticated;

-- ROW 2: search
select is(
  (select count(*) from public.search_available_therapists(current_setting('test.slot')::timestamptz)
   where id = 'dddddddd-0000-0000-0000-000000000021'),
  1::bigint,
  'row 2, client: can search and finds the available therapist'
);

-- ROW 3: book
select lives_ok(
  $$select public.book_appointment('dddddddd-0000-0000-0000-000000000021', current_setting('test.slot')::timestamptz)$$,
  'row 3, client: can book as self'
);
select is(
  (select count(*) from public.appointments
   where client_id = 'dddddddd-0000-0000-0000-000000000031'
     and therapist_id = 'dddddddd-0000-0000-0000-000000000021'
     and slot_start = current_setting('test.slot')::timestamptz),
  1::bigint,
  'row 3, client: the booking belongs to the caller'
);

-- ROW 4: read own appointments (A1 plus the new booking)
select is(
  (select count(*) from public.appointments where client_id = 'dddddddd-0000-0000-0000-000000000031'),
  2::bigint,
  'row 4, client: reads own appointments'
);

-- ROW 5: notes, own and only once completed
select is(
  (select count(*) from public.session_notes where appointment_id = 'eeeeeeee-0000-0000-0000-000000000001'),
  1::bigint,
  'row 5, client: reads the notes of own completed appointment'
);
select is(
  (select count(*) from public.session_notes sn
   join public.appointments a on a.id = sn.appointment_id
   where a.slot_start = current_setting('test.slot')::timestamptz),
  0::bigint,
  'row 5, client: no notes exist for an appointment that is not completed'
);

-- ROW 6: complete and write notes
select throws_ok(
  $$select public.complete_appointment('eeeeeeee-0000-0000-0000-000000000001', 'Catatan')$$,
  '42501', 'forbidden',
  'row 6, client: cannot complete an appointment'
);

-- ROW 7: edit own profile and availability (name only)
select lives_ok(
  $$update public.profiles set name = 'M6 Client One B' where id = 'dddddddd-0000-0000-0000-000000000031'$$,
  'row 7, client: can edit own name'
);
select throws_ok(
  $$update public.profiles set role = 'therapist' where id = 'dddddddd-0000-0000-0000-000000000031'$$,
  '42501', null,
  'row 7, client: cannot change own role'
);
with u as (
  update public.therapists set bio = 'hacked'
  where id = 'dddddddd-0000-0000-0000-000000000021' returning 1
)
select is((select count(*) from u), 0::bigint, 'row 7, client: cannot edit a therapist profile');
select throws_ok(
  $$insert into public.availability (therapist_id, weekday, hour)
    values ('dddddddd-0000-0000-0000-000000000021', 1, 9)$$,
  '42501', null,
  'row 7, client: cannot add availability'
);
with d as (
  delete from public.availability
  where therapist_id = 'dddddddd-0000-0000-0000-000000000021' returning 1
)
select is((select count(*) from d), 0::bigint, 'row 7, client: cannot delete availability');

-- ROW 8: read therapist profiles
select is(
  (select count(*) from public.profiles
   where id = 'dddddddd-0000-0000-0000-000000000021' and role = 'therapist'),
  1::bigint,
  'row 8, client: reads therapist profile names'
);
select is(
  (select count(*) from public.therapists where id = 'dddddddd-0000-0000-0000-000000000021'),
  1::bigint,
  'row 8, client: reads therapist bio, service and price'
);

-- ROW 9: other users' appointments and clients' details
select is(
  (select count(*) from public.appointments where id = 'eeeeeeee-0000-0000-0000-000000000003'),
  0::bigint,
  'row 9, client: cannot read another client appointment'
);
select is(
  (select count(*) from public.profiles where id = 'dddddddd-0000-0000-0000-000000000032'),
  0::bigint,
  'row 9, client: cannot read another client profile'
);
select throws_ok(
  $$insert into public.appointments (client_id, therapist_id, slot_start)
    values ('dddddddd-0000-0000-0000-000000000031', 'dddddddd-0000-0000-0000-000000000021', now())$$,
  '42501', null,
  'row 9, client: no direct insert on appointments (functions only)'
);
select throws_ok(
  $$update public.session_notes set notes = 'x'$$,
  '42501', null,
  'row 9, client: no direct update on session_notes (functions only)'
);

-- ============ THERAPIST T2 (not involved with C1 or A1) ============
set local role postgres;
select set_config('request.jwt.claims', '{"sub":"dddddddd-0000-0000-0000-000000000022","role":"authenticated"}', true);
set local role authenticated;

select is(
  (select count(*) from public.appointments where therapist_id = 'dddddddd-0000-0000-0000-000000000022'),
  1::bigint,
  'row 4, therapist: reads the appointments assigned to them'
);
select is(
  (select count(*) from public.session_notes where appointment_id = 'eeeeeeee-0000-0000-0000-000000000001'),
  0::bigint,
  'row 5, therapist: cannot read notes of another therapist appointment'
);
select throws_ok(
  $$select public.complete_appointment('eeeeeeee-0000-0000-0000-000000000001', 'Catatan')$$,
  '42501', 'forbidden',
  'row 6, therapist: cannot complete another therapist appointment'
);
with u as (
  update public.therapists set bio = 'hacked'
  where id = 'dddddddd-0000-0000-0000-000000000021' returning 1
)
select is((select count(*) from u), 0::bigint, 'row 7, therapist: cannot edit another therapist profile');
select throws_ok(
  $$insert into public.availability (therapist_id, weekday, hour)
    values ('dddddddd-0000-0000-0000-000000000021', 1, 9)$$,
  '42501', null,
  'row 7, therapist: cannot add availability for another therapist'
);
with d as (
  delete from public.availability
  where therapist_id = 'dddddddd-0000-0000-0000-000000000021' returning 1
)
select is((select count(*) from d), 0::bigint, 'row 7, therapist: cannot delete another therapist availability');
select is(
  (select count(*) from public.availability where therapist_id = 'dddddddd-0000-0000-0000-000000000021'),
  0::bigint,
  'row 7, therapist: cannot read another therapist availability'
);
select is(
  (select count(*) from public.appointments where id = 'eeeeeeee-0000-0000-0000-000000000001'),
  0::bigint,
  'row 9, therapist: cannot read another therapist appointment'
);
select is(
  (select count(*) from public.profiles where id = 'dddddddd-0000-0000-0000-000000000031'),
  0::bigint,
  'row 9, therapist: cannot read a client who is not on their appointments'
);

-- ============ THERAPIST T1 ============
set local role postgres;
select set_config('request.jwt.claims', '{"sub":"dddddddd-0000-0000-0000-000000000021","role":"authenticated"}', true);
set local role authenticated;

-- ROW 2 and 3, therapist: no search, no booking
select throws_ok(
  $$select * from public.search_available_therapists(current_setting('test.slot')::timestamptz)$$,
  '42501', 'forbidden',
  'row 2, therapist: cannot search'
);
select throws_ok(
  $$select public.book_appointment('dddddddd-0000-0000-0000-000000000021', current_setting('test.slot')::timestamptz)$$,
  '42501', 'forbidden',
  'row 3, therapist: cannot book'
);

-- ROW 4 and 5
select is(
  (select count(*) from public.appointments where therapist_id = 'dddddddd-0000-0000-0000-000000000021'),
  2::bigint,
  'row 4, therapist: reads the appointments assigned to them'
);
select is(
  (select count(*) from public.session_notes where appointment_id = 'eeeeeeee-0000-0000-0000-000000000001'),
  1::bigint,
  'row 5, therapist: reads notes of own appointment'
);

-- ROW 6: complete own appointment (the one C1 just booked)
select lives_ok(
  $$select public.complete_appointment(
      (select id from public.appointments
       where therapist_id = 'dddddddd-0000-0000-0000-000000000021'
         and slot_start = current_setting('test.slot')::timestamptz),
      'Catatan baru.')$$,
  'row 6, therapist: completes own appointment with notes'
);
select is(
  (select count(*) from public.appointments
   where slot_start = current_setting('test.slot')::timestamptz and completed_at is not null),
  1::bigint,
  'row 6, therapist: completed_at is set'
);

-- ROW 7: edit own profile and availability
select lives_ok(
  $$update public.therapists set bio = 'Bio baru' where id = 'dddddddd-0000-0000-0000-000000000021'$$,
  'row 7, therapist: edits own profile'
);
select lives_ok(
  $$insert into public.availability (therapist_id, weekday, hour)
    values ('dddddddd-0000-0000-0000-000000000021', 1, 11)$$,
  'row 7, therapist: adds own availability'
);
select lives_ok(
  $$delete from public.availability
    where therapist_id = 'dddddddd-0000-0000-0000-000000000021' and weekday = 1 and hour = 11$$,
  'row 7, therapist: deletes own availability'
);
select throws_ok(
  $$update public.profiles set role = 'client' where id = 'dddddddd-0000-0000-0000-000000000021'$$,
  '42501', null,
  'row 7, therapist: cannot change own role'
);

-- ROW 8: read therapist profiles
select is(
  (select count(*) from public.profiles
   where id = 'dddddddd-0000-0000-0000-000000000022' and role = 'therapist'),
  1::bigint,
  'row 8, therapist: reads other therapist profile names'
);
select is(
  (select count(*) from public.therapists where id = 'dddddddd-0000-0000-0000-000000000022'),
  1::bigint,
  'row 8, therapist: reads other therapist bio, service and price'
);

-- ROW 9: only clients on their own appointments
select is(
  (select count(*) from public.profiles where id = 'dddddddd-0000-0000-0000-000000000031'),
  1::bigint,
  'row 9, therapist: reads the client of an own appointment'
);
select is(
  (select count(*) from public.profiles where id = 'dddddddd-0000-0000-0000-000000000032'),
  0::bigint,
  'row 9, therapist: cannot read a client of someone else'
);
select throws_ok(
  $$update public.appointments set completed_at = null$$,
  '42501', null,
  'row 9, therapist: no direct update on appointments (functions only)'
);

-- ============ CLIENT C1 again: notes visible once completed ============
set local role postgres;
select set_config('request.jwt.claims', '{"sub":"dddddddd-0000-0000-0000-000000000031","role":"authenticated"}', true);
set local role authenticated;

select is(
  (select count(*) from public.session_notes sn
   join public.appointments a on a.id = sn.appointment_id
   where a.slot_start = current_setting('test.slot')::timestamptz),
  1::bigint,
  'row 5, client: reads the notes after the therapist completed the appointment'
);

-- ============ CLIENT C2 (unrelated to A1) ============
set local role postgres;
select set_config('request.jwt.claims', '{"sub":"dddddddd-0000-0000-0000-000000000032","role":"authenticated"}', true);
set local role authenticated;

select is(
  (select count(*) from public.appointments),
  (select count(*) from public.appointments where client_id = 'dddddddd-0000-0000-0000-000000000032'),
  'row 9, client: an unrelated client sees only their own appointments'
);
select is(
  (select count(*) from public.session_notes),
  0::bigint,
  'row 5, client: an unrelated client sees no notes'
);

-- ============ ANON (not logged in) ============
set local role postgres;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;

select throws_ok(
  $$insert into public.profiles (id, name) values ('dddddddd-0000-0000-0000-000000000098', 'X')$$,
  '42501', null,
  'row 1, anon: cannot write profiles directly (sign-up goes through the Auth trigger)'
);
select throws_ok(
  $$select * from public.search_available_therapists(now() + interval '1 day')$$,
  '42501', null,
  'row 2, anon: cannot search'
);
select throws_ok(
  $$select public.book_appointment('dddddddd-0000-0000-0000-000000000021', now() + interval '1 day')$$,
  '42501', null,
  'row 3, anon: cannot book'
);
select throws_ok(
  $$select * from public.appointments$$,
  '42501', null,
  'row 4, anon: cannot read appointments'
);
select throws_ok(
  $$select * from public.session_notes$$,
  '42501', null,
  'row 5, anon: cannot read notes'
);
select throws_ok(
  $$select public.complete_appointment('eeeeeeee-0000-0000-0000-000000000001', 'Catatan')$$,
  '42501', null,
  'row 6, anon: cannot complete an appointment'
);
select throws_ok(
  $$update public.profiles set name = 'x'$$,
  '42501', null,
  'row 7, anon: cannot edit profiles'
);
select throws_ok(
  $$insert into public.availability (therapist_id, weekday, hour)
    values ('dddddddd-0000-0000-0000-000000000021', 1, 9)$$,
  '42501', null,
  'row 7, anon: cannot edit availability'
);
select throws_ok(
  $$select * from public.profiles$$,
  '42501', null,
  'row 8, anon: cannot read profiles'
);
select throws_ok(
  $$select * from public.therapists$$,
  '42501', null,
  'row 8, anon: cannot read therapist details'
);
select throws_ok(
  $$select * from public.availability$$,
  '42501', null,
  'row 9, anon: cannot read availability'
);

set local role postgres;
select * from finish();
rollback;
