import { CalendarClock, CalendarDays, UserRound } from 'lucide-react';
import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { LoadError, SkeletonBlock } from '@/components/LoadStates';
import { Button } from '@/components/ui/button';
import { fetchAppointments, type Appointment } from '@/features/appointments/api';
import { TherapistAppointmentLink } from '@/features/appointments/TherapistAppointmentLink';
import { useLiveAppointments } from '@/features/appointments/useLiveAppointments';
import { LogoutButton } from '@/features/auth/LogoutButton';
import { useAuth } from '@/features/auth/useAuth';
import { useNow } from '@/lib/clock';
import { getAppointmentState } from '@/lib/lifecycle';
import { wibDateKey } from '@/lib/time';
import { useLoad } from '@/lib/useLoad';
import { id } from '../i18n/id';

const notifyNewBooking = () => toast(id.appointments.newBooking);

export function TherapistHomePage() {
  const auth = useAuth();
  const name = auth.status === 'signedIn' ? auth.profile.name : '';
  const userId = auth.status === 'signedIn' ? auth.userId : '';
  const now = useNow();
  const load = useCallback(() => fetchAppointments('therapist_id', userId), [userId]);
  const { state, retry, reload } = useLoad(load);
  const ready = useLiveAppointments({
    column: 'therapist_id',
    userId,
    event: 'INSERT',
    reload,
    onEvent: notifyNewBooking,
  });

  return (
    <main
      className="mx-auto flex min-h-dvh max-w-md flex-col gap-5 px-4 py-6"
      data-realtime={ready ? 'ready' : 'connecting'}
    >
      <header className="grid gap-1">
        <h1 className="text-2xl font-semibold">{id.therapistHome.title}</h1>
        <p data-testid="greeting" className="text-muted-foreground">
          {id.therapistHome.greeting(name)}
        </p>
      </header>

      {state.status === 'loading' ? <SkeletonBlock /> : null}
      {state.status === 'error' ? <LoadError onRetry={retry} /> : null}
      {state.status === 'ready' ? <Schedule appointments={state.data} now={now} /> : null}

      <nav className="grid gap-3">
        <Button asChild size="lg" className="h-11">
          <Link to="/therapist/calendar">
            <CalendarDays aria-hidden="true" />
            {id.therapistHome.calendarLink}
          </Link>
        </Button>
        <Button asChild size="lg" variant="secondary" className="h-11">
          <Link to="/therapist/profile">
            <UserRound aria-hidden="true" />
            {id.therapistHome.profileLink}
          </Link>
        </Button>
        <Button asChild size="lg" variant="secondary" className="h-11">
          <Link to="/therapist/availability">
            <CalendarClock aria-hidden="true" />
            {id.therapistHome.availabilityLink}
          </Link>
        </Button>
      </nav>
      <LogoutButton />
    </main>
  );
}

function Schedule({ appointments, now }: { appointments: Appointment[]; now: Date }) {
  const t = id.appointments;
  const todayKey = wibDateKey(now);
  const awaiting = appointments.filter((a) => getAppointmentState(a, now) === 'awaiting');
  const today = appointments.filter(
    (a) => wibDateKey(a.slotStart) === todayKey && getAppointmentState(a, now) !== 'awaiting',
  );
  const upcoming = appointments.filter(
    (a) => wibDateKey(a.slotStart) > todayKey && getAppointmentState(a, now) === 'booked',
  );
  const sections = [
    { key: 'awaiting', title: t.sections.needsCompletion, items: awaiting, empty: null },
    { key: 'today', title: t.sections.today, items: today, empty: t.emptyToday },
    { key: 'upcoming', title: t.sections.upcoming, items: upcoming, empty: t.emptyUpcoming },
  ];

  return sections
    .filter((section) => section.items.length > 0 || section.empty)
    .map((section) => (
      <section key={section.key} className="grid gap-3" data-testid={`section-${section.key}`}>
        <h2 className="font-medium">{section.title}</h2>
        {section.items.length === 0 ? (
          <p className="text-sm text-muted-foreground">{section.empty}</p>
        ) : (
          section.items.map((appointment) => (
            <TherapistAppointmentLink key={appointment.id} appointment={appointment} now={now} />
          ))
        )}
      </section>
    ));
}
