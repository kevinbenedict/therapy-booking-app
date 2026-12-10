-- M1: roles, profiles, sign-up trigger, role helper, RLS on profiles.

create type public.app_role as enum ('client', 'therapist');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.app_role not null default 'client',
  name text not null check (length(trim(name)) > 0),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Explicit privileges: do not rely on the project's default grants.
-- Users can read profiles (filtered by RLS) and update ONLY their own name column.
-- Nobody can insert or delete through the API, and nobody can change `role` through the API.
revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;
grant update (name) on table public.profiles to authenticated;

create policy profiles_select_own on public.profiles
  for select to authenticated
  using (id = (select auth.uid()));

-- Therapist profiles are visible to every signed-in user (needed for search results in M3).
create policy profiles_select_therapists on public.profiles
  for select to authenticated
  using (role = 'therapist');

-- A therapist reading the clients on their own appointments is added in M3, when `appointments` exists.

create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Role lookup for later policies and functions. security definer avoids recursive RLS.
create function public.current_app_role()
returns public.app_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = (select auth.uid())
$$;

revoke execute on function public.current_app_role() from public, anon;
grant execute on function public.current_app_role() to authenticated;

-- Sign-up always creates a CLIENT profile. Anything the browser sends as a role is ignored.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, role, name)
  values (
    new.id,
    'client',
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
      nullif(split_part(new.email, '@', 1), ''),
      'Pengguna'
    )
  );
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
