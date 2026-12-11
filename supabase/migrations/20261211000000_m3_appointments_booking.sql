-- M3: appointments, their RLS, the deferred profiles policy, and the booking functions.

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.profiles (id),
  therapist_id uuid not null references public.therapists (id),
  slot_start timestamptz not null,
  payment_status text not null default 'mock_paid' check (payment_status = 'mock_paid'),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (therapist_id, slot_start)
);

create index appointments_client_idx on public.appointments (client_id);

alter table public.appointments enable row level security;

-- Explicit privileges: read only. All writes go through the security definer functions below.
revoke all on table public.appointments from anon, authenticated;
grant select on table public.appointments to authenticated;
-- The seed script (secret key) inserts past appointments in M5.
grant select, insert, update, delete on table public.appointments to service_role;

create policy appointments_select_own on public.appointments
  for select to authenticated
  using (client_id = (select auth.uid()) or therapist_id = (select auth.uid()));

-- Deferred from M1: a therapist reads the profile of a client who has an appointment with them.
-- `appointments` policies never read `profiles`, so this cannot recurse.
create policy profiles_select_clients_of_therapist on public.profiles
  for select to authenticated
  using (
    role = 'client'
    and exists (
      select 1
      from public.appointments a
      where a.client_id = profiles.id and a.therapist_id = (select auth.uid())
    )
  );

-- Slot rules shared by search and booking (spec 6.1). Internal: only the functions below call it.
-- Raises invalid_slot unless the slot is in the future, on the hour (WIB) and starts 08:00 to 17:00 WIB.
create function public.assert_bookable_slot(p_slot_start timestamptz)
returns void
language plpgsql
stable
set search_path = public
as $$
declare
  v_local timestamp := p_slot_start at time zone 'Asia/Jakarta';
begin
  if p_slot_start is null
    or p_slot_start <= now()
    or v_local <> date_trunc('hour', v_local)
    or extract(hour from v_local) not between 8 and 17
  then
    raise exception 'invalid_slot';
  end if;
end;
$$;

revoke execute on function public.assert_bookable_slot(timestamptz) from public, anon, authenticated;

create function public.search_available_therapists(p_slot_start timestamptz)
returns table (
  id uuid,
  name text,
  bio text,
  service_name text,
  service_description text,
  price_idr integer
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_local timestamp := p_slot_start at time zone 'Asia/Jakarta';
  v_weekday smallint := extract(isodow from v_local);
  v_hour smallint := extract(hour from v_local);
begin
  if (select auth.uid()) is null or public.current_app_role() is distinct from 'client' then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  perform public.assert_bookable_slot(p_slot_start);

  -- No appointment or client data is read for the result, only whether a booking exists.
  return query
    select t.id, p.name, t.bio, t.service_name, t.service_description, t.price_idr
    from public.therapists t
    join public.profiles p on p.id = t.id
    join public.availability av
      on av.therapist_id = t.id and av.weekday = v_weekday and av.hour = v_hour
    where not exists (
      select 1
      from public.appointments ap
      where ap.therapist_id = t.id and ap.slot_start = p_slot_start
    )
    order by p.name;
end;
$$;

revoke execute on function public.search_available_therapists(timestamptz) from public, anon;
grant execute on function public.search_available_therapists(timestamptz) to authenticated;

create function public.book_appointment(p_therapist_id uuid, p_slot_start timestamptz)
returns public.appointments
language plpgsql
security definer
set search_path = public
as $$
declare
  v_local timestamp := p_slot_start at time zone 'Asia/Jakarta';
  v_row public.appointments;
begin
  if (select auth.uid()) is null or public.current_app_role() is distinct from 'client' then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  perform public.assert_bookable_slot(p_slot_start);

  if not exists (
    select 1
    from public.availability av
    where av.therapist_id = p_therapist_id
      and av.weekday = extract(isodow from v_local)
      and av.hour = extract(hour from v_local)
  ) then
    raise exception 'therapist_unavailable';
  end if;

  begin
    insert into public.appointments (client_id, therapist_id, slot_start, payment_status)
    values ((select auth.uid()), p_therapist_id, p_slot_start, 'mock_paid')
    returning * into v_row;
  exception
    when unique_violation then
      raise exception 'slot_taken';
  end;

  return v_row;
end;
$$;

revoke execute on function public.book_appointment(uuid, timestamptz) from public, anon;
grant execute on function public.book_appointment(uuid, timestamptz) to authenticated;
