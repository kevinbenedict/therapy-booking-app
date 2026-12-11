import { useCallback, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { LoadError, SkeletonBlock } from '@/components/LoadStates';
import { PageShell } from '@/components/PageShell';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { formatIDR } from '@/lib/format';
import { paymentProvider } from '@/lib/payment';
import { formatSlotRange, formatWibDate, parseSlotParam } from '@/lib/time';
import { useLoad } from '@/lib/useLoad';
import { id } from '../../i18n/id';
import { bookAppointment, fetchTherapistOption, type TherapistOption } from './api';
import type { ResultsNotice } from './ResultsPage';

// Pay with the mock provider, then book. The server sets payment_status; the client never sends it.
export function PayPage() {
  const [params] = useSearchParams();
  const slot = parseSlotParam(params.get('slot'));
  const therapistId = params.get('therapist');
  const load = useCallback(
    () => (therapistId ? fetchTherapistOption(therapistId) : Promise.resolve(null)),
    [therapistId],
  );
  const { state, retry } = useLoad(load);

  if (!slot || !therapistId) return <Navigate to="/app" replace />;
  const slotParam = slot.toISOString();
  const backTo = `/app/results?slot=${encodeURIComponent(slotParam)}`;

  return (
    <PageShell
      title={id.booking.pay.title}
      backTo={backTo}
      backLabel={id.common.back}
    >
      {state.status === 'loading' ? <SkeletonBlock /> : null}
      {state.status === 'error' ? <LoadError onRetry={retry} /> : null}
      {state.status === 'ready' ? (
        state.data ? (
          <Summary therapist={state.data} slot={slot} backTo={backTo} />
        ) : (
          <div className="grid gap-3">
            <p className="text-muted-foreground">{id.booking.pay.notFound}</p>
            <Button asChild variant="outline" className="w-fit">
              <Link to="/app">{id.booking.results.changeTime}</Link>
            </Button>
          </div>
        )
      ) : null}
    </PageShell>
  );
}

function Summary(props: { therapist: TherapistOption; slot: Date; backTo: string }) {
  const t = id.booking.pay;
  const navigate = useNavigate();
  const [paying, setPaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const { therapist, slot } = props;

  async function pay() {
    setPaying(true);
    setFailed(false);
    try {
      await paymentProvider.pay(therapist.priceIdr, { therapistId: therapist.id, slotStart: slot });
    } catch {
      setFailed(true);
      setPaying(false);
      return;
    }
    const result = await bookAppointment(therapist.id, slot);
    if (result.ok) {
      navigate(`/app/confirmation/${result.appointmentId}`, { replace: true });
      return;
    }
    if (result.kind === 'generic') {
      setFailed(true);
      setPaying(false);
      return;
    }
    // Slot taken, past, or toggled off meanwhile: back to the results with the reason.
    const state: ResultsNotice = { notice: result.kind };
    navigate(props.backTo, { replace: true, state });
  }

  return (
    <>
      <Card className="py-4">
        <CardContent className="grid gap-3 px-4">
          <Row label={t.therapist} value={therapist.name} />
          <Row label={t.service} value={therapist.serviceName} />
          <Row label={t.date} value={formatWibDate(slot)} />
          <Row label={t.time} value={formatSlotRange(slot)} />
          <div className="flex items-baseline justify-between border-t pt-3">
            <span className="font-medium">{t.total}</span>
            <span className="text-lg font-semibold" data-testid="pay-total">
              {formatIDR(therapist.priceIdr)}
            </span>
          </div>
        </CardContent>
      </Card>
      {failed ? (
        <Alert variant="destructive">
          <AlertDescription>{id.common.error}</AlertDescription>
        </Alert>
      ) : null}
      <Button size="lg" disabled={paying} onClick={() => void pay()} data-testid="pay-button">
        {paying ? t.paying : t.pay}
      </Button>
    </>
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
