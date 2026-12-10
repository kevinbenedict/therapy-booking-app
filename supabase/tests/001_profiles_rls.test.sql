begin;

-- Remote runs (`supabase test db --remote`) log in as the temporary role cli_login_postgres,
-- which cannot use the `extensions` schema where pgTAP lives. Switch to postgres first.
-- Locally the session user is already postgres, so this changes nothing.
-- Every later "back to the owner" step must also be `set local role postgres`, not `reset role`,
-- because `reset role` would return to cli_login_postgres.
set local role postgres;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(20);

-- Fixtures (run as the test owner). The sign-up trigger creates the profiles.
insert into auth.users (id, email, raw_user_meta_data) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'client.a@test.local', '{"name":"Client A"}'),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'client.b@test.local', '{"name":"Client B"}'),
  ('aaaaaaaa-0000-0000-0000-000000000003', 'sneaky@test.local', '{"name":"Sneaky","role":"therapist"}'),
  ('aaaaaaaa-0000-0000-0000-000000000004', 'blank@test.local', '{"name":"   "}'),
  ('aaaaaaaa-0000-0000-0000-000000000005', 'therapist@test.local', '{"name":"Therapist T"}');

update public.profiles set role = 'therapist' where id = 'aaaaaaaa-0000-0000-0000-000000000005';

-- Structure and sign-up trigger
select is(
  (select relrowsecurity from pg_class where oid = 'public.profiles'::regclass),
  true,
  'RLS is enabled on profiles'
);
select is(
  (select role::text from public.profiles where id = 'aaaaaaaa-0000-0000-0000-000000000001'),
  'client',
  'sign-up creates a client profile'
);
select is(
  (select name from public.profiles where id = 'aaaaaaaa-0000-0000-0000-000000000001'),
  'Client A',
  'name comes from the sign-up metadata'
);
select is(
  (select role::text from public.profiles where id = 'aaaaaaaa-0000-0000-0000-000000000003'),
  'client',
  'a role sent in the sign-up metadata is ignored'
);
select is(
  (select name from public.profiles where id = 'aaaaaaaa-0000-0000-0000-000000000004'),
  'blank',
  'a blank name falls back to the email local part'
);

-- As client A
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
set local role authenticated;

select is(
  (select count(*) from public.profiles where id = 'aaaaaaaa-0000-0000-0000-000000000001'),
  1::bigint,
  'a client reads their own profile'
);
select is(
  (select count(*) from public.profiles where id = 'aaaaaaaa-0000-0000-0000-000000000002'),
  0::bigint,
  'a client cannot read another client profile'
);
select is(
  (select count(*) from public.profiles where id = 'aaaaaaaa-0000-0000-0000-000000000005' and role = 'therapist'),
  1::bigint,
  'a client can read therapist profiles'
);
select is(public.current_app_role()::text, 'client', 'current_app_role returns client');
select lives_ok(
  $$update public.profiles set name = 'Client A2' where id = 'aaaaaaaa-0000-0000-0000-000000000001'$$,
  'a client can update their own name'
);
select is(
  (select name from public.profiles where id = 'aaaaaaaa-0000-0000-0000-000000000001'),
  'Client A2',
  'the name was updated'
);
select throws_ok(
  $$update public.profiles set role = 'therapist' where id = 'aaaaaaaa-0000-0000-0000-000000000001'$$,
  '42501',
  null,
  'a client cannot change their own role'
);
-- A data-modifying CTE must be at the top level of the statement, so it wraps the assertion.
with u as (
  update public.profiles set name = 'Hacked'
  where id = 'aaaaaaaa-0000-0000-0000-000000000002' returning 1
)
select is(
  (select count(*) from u),
  0::bigint,
  'a client cannot update another profile'
);
select throws_ok(
  $$insert into public.profiles (id, name) values ('aaaaaaaa-0000-0000-0000-000000000009', 'X')$$,
  '42501',
  null,
  'a client cannot insert profiles'
);
select throws_ok(
  $$delete from public.profiles where id = 'aaaaaaaa-0000-0000-0000-000000000001'$$,
  '42501',
  null,
  'a client cannot delete profiles'
);

-- As the therapist
set local role postgres;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000005","role":"authenticated"}', true);
set local role authenticated;

select is(
  (select count(*) from public.profiles where role = 'client'),
  0::bigint,
  'a therapist cannot read client profiles (access via appointments arrives in M3)'
);
select is(public.current_app_role()::text, 'therapist', 'current_app_role returns therapist');
select is(
  (select count(*) from public.profiles where id in (
    'aaaaaaaa-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000002',
    'aaaaaaaa-0000-0000-0000-000000000003', 'aaaaaaaa-0000-0000-0000-000000000004',
    'aaaaaaaa-0000-0000-0000-000000000005')),
  1::bigint,
  'a therapist sees only therapist profiles among the fixtures (their own)'
);

-- As an anonymous visitor
set local role postgres;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;

select throws_ok($$select * from public.profiles$$, '42501', null, 'anon cannot read profiles');
select throws_ok($$select public.current_app_role()$$, '42501', null, 'anon cannot call current_app_role');

set local role postgres;
select * from finish();
rollback;