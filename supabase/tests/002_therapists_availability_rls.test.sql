begin;

-- See 001 for why remote runs switch to postgres.
set local role postgres;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(24);

-- Fixtures. The database may already hold seed data, so assertions filter by these ids.
insert into auth.users (id, email, raw_user_meta_data) values
  ('aaaaaaaa-0000-0000-0000-000000000011', 'm2.therapist1@test.local', '{"name":"Therapist One"}'),
  ('aaaaaaaa-0000-0000-0000-000000000012', 'm2.therapist2@test.local', '{"name":"Therapist Two"}'),
  ('aaaaaaaa-0000-0000-0000-000000000013', 'm2.client@test.local', '{"name":"Client"}');
update public.profiles set role = 'therapist' where id in ('aaaaaaaa-0000-0000-0000-000000000011', 'aaaaaaaa-0000-0000-0000-000000000012');
insert into public.therapists (id, service_name, price_idr) values
  ('aaaaaaaa-0000-0000-0000-000000000011', 'Service One', 100000),
  ('aaaaaaaa-0000-0000-0000-000000000012', 'Service Two', 200000);
insert into public.availability (therapist_id, weekday, hour) values
  ('aaaaaaaa-0000-0000-0000-000000000011', 1, 10),
  ('aaaaaaaa-0000-0000-0000-000000000012', 1, 10);

select is(
  (select relrowsecurity from pg_class where oid = 'public.therapists'::regclass),
  true,
  'RLS is enabled on therapists'
);
select is(
  (select relrowsecurity from pg_class where oid = 'public.availability'::regclass),
  true,
  'RLS is enabled on availability'
);

-- As therapist 1
set local role postgres;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000011","role":"authenticated"}', true);
set local role authenticated;
select is(
  (select count(*) from public.availability where therapist_id = 'aaaaaaaa-0000-0000-0000-000000000011'),
  1::bigint,
  'a therapist reads their own availability'
);
select is(
  (select count(*) from public.availability where therapist_id = 'aaaaaaaa-0000-0000-0000-000000000012'),
  0::bigint,
  'a therapist cannot read another therapist availability'
);
with changed as (
  update public.therapists set price_idr = 300000 where id = 'aaaaaaaa-0000-0000-0000-000000000011' returning 1
)
select is((select count(*) from changed), 1::bigint, 'a therapist updates their own profile');
with changed as (
  update public.therapists set price_idr = 1 where id = 'aaaaaaaa-0000-0000-0000-000000000012' returning 1
)
select is((select count(*) from changed), 0::bigint, 'a therapist cannot update another therapist profile');
select lives_ok(
  $$insert into public.availability (therapist_id, weekday, hour) values ('aaaaaaaa-0000-0000-0000-000000000011', 2, 9)$$,
  'a therapist adds their own slot'
);
select throws_ok(
  $$insert into public.availability (therapist_id, weekday, hour) values ('aaaaaaaa-0000-0000-0000-000000000012', 2, 9)$$,
  '42501',
  null,
  'a therapist cannot add a slot for another therapist'
);
with changed as (
  delete from public.availability where therapist_id = 'aaaaaaaa-0000-0000-0000-000000000012' returning 1
)
select is((select count(*) from changed), 0::bigint, 'a therapist cannot remove another therapist slots');
with changed as (
  delete from public.availability where therapist_id = 'aaaaaaaa-0000-0000-0000-000000000011' and weekday = 2 returning 1
)
select is((select count(*) from changed), 1::bigint, 'a therapist removes their own slot');
select throws_ok(
  $$update public.availability set hour = 11 where therapist_id = 'aaaaaaaa-0000-0000-0000-000000000011'$$,
  '42501',
  null,
  'availability rows cannot be updated'
);
select throws_ok(
  $$insert into public.availability (therapist_id, weekday, hour) values ('aaaaaaaa-0000-0000-0000-000000000011', 8, 9)$$,
  '23514',
  null,
  'weekday must be 1 to 7'
);
select throws_ok(
  $$insert into public.availability (therapist_id, weekday, hour) values ('aaaaaaaa-0000-0000-0000-000000000011', 1, 18)$$,
  '23514',
  null,
  'the last slot starts at 17:00'
);
select throws_ok(
  $$insert into public.therapists (id, service_name, price_idr) values ('aaaaaaaa-0000-0000-0000-000000000013', 'X', 1)$$,
  '42501',
  null,
  'therapist rows cannot be inserted through the API'
);
select throws_ok(
  $$delete from public.therapists where id = 'aaaaaaaa-0000-0000-0000-000000000011'$$,
  '42501',
  null,
  'therapist rows cannot be deleted through the API'
);

-- As a client
set local role postgres;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000013","role":"authenticated"}', true);
set local role authenticated;
select is(
  (select count(*) from public.therapists where id in ('aaaaaaaa-0000-0000-0000-000000000011', 'aaaaaaaa-0000-0000-0000-000000000012')),
  2::bigint,
  'a client reads therapist profiles'
);
with changed as (
  update public.therapists set price_idr = 1 where id = 'aaaaaaaa-0000-0000-0000-000000000011' returning 1
)
select is((select count(*) from changed), 0::bigint, 'a client cannot update a therapist profile');
select is(
  (select count(*) from public.availability where therapist_id in ('aaaaaaaa-0000-0000-0000-000000000011', 'aaaaaaaa-0000-0000-0000-000000000012')),
  0::bigint,
  'a client cannot read availability'
);
select throws_ok(
  $$insert into public.availability (therapist_id, weekday, hour) values ('aaaaaaaa-0000-0000-0000-000000000011', 3, 9)$$,
  '42501',
  null,
  'a client cannot add a slot'
);
with changed as (
  delete from public.availability where therapist_id = 'aaaaaaaa-0000-0000-0000-000000000011' returning 1
)
select is((select count(*) from changed), 0::bigint, 'a client cannot remove slots');

-- As an anonymous visitor
set local role postgres;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
select throws_ok(
  $$select * from public.therapists$$,
  '42501',
  null,
  'anon cannot read therapists'
);
select throws_ok(
  $$select * from public.availability$$,
  '42501',
  null,
  'anon cannot read availability'
);

-- Therapist 2 was not touched by anyone else
set local role postgres;
select is(
  (select price_idr from public.therapists where id = 'aaaaaaaa-0000-0000-0000-000000000012'),
  200000,
  'therapist 2 price is unchanged'
);
select is(
  (select count(*) from public.availability where therapist_id = 'aaaaaaaa-0000-0000-0000-000000000012'),
  1::bigint,
  'therapist 2 slot is still there'
);

set local role postgres;
select * from finish();
rollback;
