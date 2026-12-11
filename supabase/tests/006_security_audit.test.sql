begin;

-- See 001 for why remote runs switch to postgres.
set local role postgres;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(16);

-- M6: structural audit of the whole public schema. These assertions look at every table and
-- function, so a table or function added later without RLS or grants makes this test fail.

-- RLS
select is(
  (select count(*)
   from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind in ('r', 'p') and not c.relrowsecurity),
  0::bigint,
  'RLS is enabled on every table in public'
);
select is(
  (select count(*)
   from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind in ('r', 'p')
     and not exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname)),
  0::bigint,
  'every table in public has at least one explicit policy'
);
select is(
  (select count(*)
   from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind in ('r', 'p')
     and has_table_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,DELETE')),
  0::bigint,
  'anon has no privilege on any table in public'
);

-- No direct writes for users on appointments and session_notes
select is(
  (select count(*)
   from (values ('public.appointments'), ('public.session_notes')) t (name)
   where has_table_privilege('authenticated', t.name, 'INSERT,UPDATE,DELETE')),
  0::bigint,
  'authenticated has no insert, update or delete on appointments and session_notes'
);

-- Role cannot be changed by users
select is(
  has_column_privilege('authenticated', 'public.profiles', 'role', 'UPDATE'),
  false,
  'authenticated cannot update profiles.role'
);
select is(
  has_column_privilege('authenticated', 'public.profiles', 'name', 'UPDATE'),
  true,
  'authenticated can update profiles.name'
);
select is(
  (select count(*) from pg_trigger
   where tgrelid = 'auth.users'::regclass and tgname = 'on_auth_user_created' and not tgisinternal),
  1::bigint,
  'the sign-up trigger exists on auth.users'
);

-- security definer functions in public
select is(
  (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.prosecdef
     and not coalesce(p.proconfig @> array['search_path=public'], false)
     and p.prorettype not in ('trigger'::regtype, 'event_trigger'::regtype)),
  0::bigint,
  'every security definer function sets search_path = public'
);
select is(
  (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.prosecdef
     and has_function_privilege('anon', p.oid, 'EXECUTE')
     and p.prorettype not in ('trigger'::regtype, 'event_trigger'::regtype)),
  0::bigint,
  'no security definer function is executable by anon or public'
);
select is(
  (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.prosecdef and p.prorettype <> 'trigger'::regtype
     and not has_function_privilege('authenticated', p.oid, 'EXECUTE')),
  0::bigint,
  'every callable security definer function is executable by authenticated'
);
select is(
  (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.prosecdef and p.prorettype <> 'trigger'::regtype
     and p.prosrc !~ 'auth\.uid\(\)'
     and p.prorettype not in ('trigger'::regtype, 'event_trigger'::regtype)),
  0::bigint,
  'every callable security definer function checks auth.uid()'
);
select is(
  (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public'
     and p.proname in ('search_available_therapists', 'book_appointment', 'complete_appointment')
     and (not p.prosecdef or p.prosrc !~ 'current_app_role')),
  0::bigint,
  'search, book and complete are security definer and check the caller role'
);
select is(
  (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public'
     and p.proname in ('search_available_therapists', 'book_appointment', 'complete_appointment')),
  3::bigint,
  'exactly the three spec functions exist (a new RPC must be reviewed against the spec)'
);
select is(
  (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.prosecdef and p.prorettype = 'trigger'::regtype
     and (has_function_privilege('anon', p.oid, 'EXECUTE')
          or has_function_privilege('authenticated', p.oid, 'EXECUTE'))),
  0::bigint,
  'trigger functions are not callable through the API'
);
select is(
  has_function_privilege('authenticated', 'public.assert_bookable_slot(timestamptz)', 'EXECUTE'),
  false,
  'the internal slot helper is not callable through the API'
);

-- Realtime publishes only appointments
select is(
  (select array_agg(tablename::text order by tablename) from pg_publication_tables
   where pubname = 'supabase_realtime' and schemaname = 'public'),
  array['appointments'],
  'Realtime publishes only public.appointments'
);

select * from finish();
rollback;
