-- M2: therapist profiles and weekly availability.

create table public.therapists (
  id uuid primary key references public.profiles (id) on delete cascade,
  bio text not null default '',
  service_name text not null check (length(trim(service_name)) > 0),
  service_description text not null default '',
  price_idr integer not null check (price_idr >= 0)
);

create table public.availability (
  therapist_id uuid not null references public.therapists (id) on delete cascade,
  weekday smallint not null check (weekday between 1 and 7), -- ISO: 1 = Monday
  hour smallint not null check (hour between 8 and 17), -- WIB start hour
  primary key (therapist_id, weekday, hour)
);

alter table public.therapists enable row level security;
alter table public.availability enable row level security;

-- Explicit privileges: do not rely on the project's default grants.
revoke all on table public.therapists from anon, authenticated;
grant select on table public.therapists to authenticated;
grant update (bio, service_name, service_description, price_idr)
  on table public.therapists to authenticated;

revoke all on table public.availability from anon, authenticated;
grant select, insert, delete on table public.availability to authenticated;

-- The seed script (secret key) writes these tables through the API.
grant select, insert, update, delete
  on table public.profiles, public.therapists, public.availability to service_role;

create policy therapists_select_all on public.therapists
  for select to authenticated
  using (true);

create policy therapists_update_own on public.therapists
  for update to authenticated
  using (id = (select auth.uid()) and (select public.current_app_role()) = 'therapist')
  with check (id = (select auth.uid()) and (select public.current_app_role()) = 'therapist');

-- Clients never read availability directly; the M3 search function does it for them.
create policy availability_select_own on public.availability
  for select to authenticated
  using (therapist_id = (select auth.uid()));

create policy availability_insert_own on public.availability
  for insert to authenticated
  with check (
    therapist_id = (select auth.uid()) and (select public.current_app_role()) = 'therapist'
  );

create policy availability_delete_own on public.availability
  for delete to authenticated
  using (therapist_id = (select auth.uid()) and (select public.current_app_role()) = 'therapist');
