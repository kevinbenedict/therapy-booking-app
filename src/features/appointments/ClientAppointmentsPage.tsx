import { ChevronDown, ChevronUp } from 'lucide-react';
import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { LoadError, SkeletonBlock } from '@/components/LoadStates';
import { PageShell } from '@/components/PageShell';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/features/auth/useAuth';
import { useNow } from '@/lib/clock';
import { getAppointmentState, type AppointmentState } from '@/lib/lifecycle';
import { useLoad } from '@/lib/useLoad';
import { id } from '../../i18n/id';
import { fetchAppointments, type Appointment } from './api';
import { AppointmentCard } from './AppointmentCard';
import { useLiveAppointments } from './useLiveAppointments';

export function ClientAppointmentsPage() {
  const t = id.appointments;
  const auth = useAuth();
  const userId = auth.status === 'signedIn' ? auth.userId : '';
  const now = useNow();
  const load = useCallback(() => fetchAppointments('client_id', userId), [userId]);
  const { state, retry, reload } = useLoad(load);
  const ready = useLiveAppointments({ column: 'client_id', userId, event: 'UPDATE', reload });

  return (
    <PageShell title={t.title} backTo="/app" backLabel={id.common.back}>
      <div className="grid gap-5" data-realtime={ready ? 'ready' : 'connecting'}>
        {state.status === 'loading' ? <SkeletonBlock /> : null}
        {state.status === 'error' ? <LoadError onRetry={retry} /> : null}
        {state.status === 'ready' ? <Sections appointments={state.data} now={now} /> : null}
      </div>
    </PageShell>
  );
}

function Sections({ appointments, now }: { appointments: Appointment[]; now: Date }) {
  const t = id.appointments;
  if (appointments.length === 0) {
    return (
      <div className="grid gap-3">
        <p className="text-muted-foreground">{t.empty}</p>
        <Button asChild className="h-11 w-fit">
          <Link to="/app">{t.book}</Link>
        </Button>
      </div>
    );
  }
  const withState = appointments.map((appointment) => ({
    appointment,
    state: getAppointmentState(appointment, now),
  }));
  const of = (wanted: AppointmentState) => withState.filter((item) => item.state === wanted);
  const sections = [
    { key: 'ongoing', title: t.sections.ongoing, items: of('ongoing') },
    { key: 'awaiting', title: t.sections.awaiting, items: of('awaiting') },
    { key: 'upcoming', title: t.sections.upcoming, items: of('booked') },
    // Newest history first.
    { key: 'completed', title: t.sections.completed, items: of('completed').reverse() },
  ];

  return sections
    .filter((section) => section.items.length > 0)
    .map((section) => (
      <section key={section.key} className="grid gap-3" data-testid={`section-${section.key}`}>
        <h2 className="font-medium">{section.title}</h2>
        {section.items.map((item) => (
          <AppointmentCard
            key={item.appointment.id}
            appointment={item.appointment}
            state={item.state}
            title={item.appointment.therapistName}
          >
            {item.state === 'completed' && item.appointment.notes ? (
              <Notes text={item.appointment.notes} />
            ) : null}
          </AppointmentCard>
        ))}
      </section>
    ));
}

function Notes({ text }: { text: string }) {
  const t = id.appointments;
  const [open, setOpen] = useState(false);
  const Icon = open ? ChevronUp : ChevronDown;
  return (
    <div className="grid gap-2">
      <Button
        variant="outline"
        className="h-11 w-fit"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        data-testid="notes-toggle"
      >
        <Icon aria-hidden="true" />
        {open ? t.hideNotes : t.showNotes}
      </Button>
      {open ? (
        <p className="rounded-md bg-muted p-3 text-sm whitespace-pre-wrap" data-testid="notes-text">
          {text}
        </p>
      ) : null}
    </div>
  );
}
