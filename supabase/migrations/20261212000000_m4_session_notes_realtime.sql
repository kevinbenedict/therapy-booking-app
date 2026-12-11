-- M4: session notes, complete_appointment, Realtime on appointments.

create table public.session_notes (
  appointment_id uuid primary key references public.appointments (id) on delete cascade,
  notes text not null check (length(trim(notes)) > 0),
  saved_at timestamptz not null default now()
);

alter table public.session_notes enable row level security;

-- Read only for users. The one write path is complete_appointment below.
revoke all on table public.session_notes from anon, authenticated;
grant select on table public.session_notes to authenticated;
-- The seed script (secret key) inserts past notes in M5.
grant select, insert, update, delete on table public.session_notes to service_role;

create policy session_notes_select_participants on public.session_notes
  for select to authenticated
  using (
    exists (
      select 1
      from public.appointments a
      where a.id = session_notes.appointment_id
        and (a.client_id = (select auth.uid()) or a.therapist_id = (select auth.uid()))
    )
  );

-- Sets completed_at and stores the notes atomically. Deliberately no time check (spec 6.7).
create function public.complete_appointment(p_appointment_id uuid, p_notes text)
returns public.appointments
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.appointments;
begin
  if (select auth.uid()) is null or public.current_app_role() is distinct from 'therapist' then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  -- The row lock makes a concurrent second call wait, then fail with already_completed.
  select * into v_row
  from public.appointments
  where id = p_appointment_id and therapist_id = (select auth.uid())
  for update;

  if not found then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if v_row.completed_at is not null then
    raise exception 'already_completed';
  end if;
  -- trim() only removes spaces, so check for any non-whitespace character.
  if p_notes is null or p_notes !~ '[^[:space:]]' then
    raise exception 'empty_notes';
  end if;

  update public.appointments set completed_at = now()
  where id = p_appointment_id
  returning * into v_row;

  insert into public.session_notes (appointment_id, notes)
  values (p_appointment_id, btrim(p_notes, E' \t\n\r'));

  return v_row;
end;
$$;

revoke execute on function public.complete_appointment(uuid, text) from public, anon;
grant execute on function public.complete_appointment(uuid, text) to authenticated;

-- Realtime: RLS applies, so each user only receives their own rows.
alter publication supabase_realtime add table public.appointments;
