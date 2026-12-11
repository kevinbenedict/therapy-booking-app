import { CircleCheck } from 'lucide-react';
import { useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import { LoadError, SkeletonBlock } from '@/components/LoadStates';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { formatIDR } from '@/lib/format';
import { formatSlotRange, formatWibDate } from '@/lib/time';
import { useLoad } from '@/lib/useLoad';
import { id } from '../../i18n/id';
import { fetchAppointment, fetchTherapistOption } from './api';

export function ConfirmationPage() {
  const t = id.booking.confirmation;
  const { appointmentId = '' } = useParams();
  const load = useCallback(async () => {
    const appointment = await fetchAppointment(appointmentId);
    if (!appointment) return null;
    const therapist = await fetchTherapistOption(appointment.therapistId);
    return therapist ? { appointment, therapist } : null;
  }, [appointmentId]);
  const { state, retry } = useLoad(load);

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-5 px-4 py-6">
      {state.status === 'loading' ? <SkeletonBlock /> : null}
      {state.status === 'error' ? <LoadError onRetry={retry} /> : null}
      {state.status === 'ready' && !state.data ? (
        <div className="grid gap-3">
          <p className="text-muted-foreground">{t.notFound}</p>
          <Button asChild variant="outline" className="w-fit">
            <Link to="/app">{t.bookAnother}</Link>
          </Button>
        </div>
      ) : null}
      {state.status === 'ready' && state.data ? (
        <>
          <header className="grid justify-items-center gap-2 text-center">
            <CircleCheck aria-hidden="true" className="size-12 text-primary" />
            <h1 className="text-2xl font-semibold" data-testid="confirmation-title">
              {t.title}
            </h1>
            <p className="text-muted-foreground">{t.body}</p>
            <Badge variant="secondary">{t.paid}</Badge>
          </header>
          <Card className="py-4" data-testid="confirmation-details">
            <CardContent className="grid gap-3 px-4">
              <Row label={id.booking.pay.therapist} value={state.data.therapist.name} />
              <Row label={id.booking.pay.service} value={state.data.therapist.serviceName} />
              <Row label={id.booking.pay.date} value={formatWibDate(state.data.appointment.slotStart)} />
              <Row label={id.booking.pay.time} value={formatSlotRange(state.data.appointment.slotStart)} />
              <Row label={id.booking.pay.total} value={formatIDR(state.data.therapist.priceIdr)} />
            </CardContent>
          </Card>
          <Button asChild size="lg">
            <Link to="/app/appointments">{id.clientHome.appointmentsLink}</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/app">{t.bookAnother}</Link>
          </Button>
        </>
      ) : null}
    </main>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-right">{value}</span>
    </div>
  );
}
