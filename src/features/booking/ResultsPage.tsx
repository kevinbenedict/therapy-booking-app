import { useCallback } from 'react';
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { LoadError, SkeletonBlock } from '@/components/LoadStates';
import { PageShell } from '@/components/PageShell';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getNow, useNow } from '@/lib/clock';
import { formatIDR } from '@/lib/format';
import { formatSlotRange, formatWibDate, isSlotInFuture, parseSlotParam } from '@/lib/time';
import { useLoad } from '@/lib/useLoad';
import { id } from '../../i18n/id';
import { searchTherapists, type SearchResult } from './api';
import type { BookingErrorKind } from './errors';

// Set by the payment screen when it sends the client back here.
export type ResultsNotice = { notice?: BookingErrorKind };

export function ResultsPage() {
  const t = id.booking.results;
  const [params] = useSearchParams();
  const location = useLocation();
  const now = useNow();
  const slot = parseSlotParam(params.get('slot'));
  const notice = (location.state as ResultsNotice | null)?.notice;

  const slotParam = params.get('slot');
  const load = useCallback(async (): Promise<SearchResult | null> => {
    const target = parseSlotParam(slotParam);
    return target && isSlotInFuture(target, getNow()) ? searchTherapists(target) : null;
  }, [slotParam]);
  const { state, retry } = useLoad(load);

  if (!slot) return <Navigate to="/app" replace />;

  const past = !isSlotInFuture(slot, now);
  const slotLabel = `${formatWibDate(slot)}, ${formatSlotRange(slot)}`;

  return (
    <PageShell
      title={t.title}
      description={slotLabel}
      backTo="/app"
      backLabel={id.common.back}
    >
      {notice ? (
        <Alert variant="destructive" data-testid="results-notice">
          <AlertDescription>{id.booking.errors[notice]}</AlertDescription>
        </Alert>
      ) : null}
      {past ? <Problem kind="invalidSlot" /> : null}
      {!past && state.status === 'loading' ? <SkeletonBlock /> : null}
      {!past && state.status === 'error' ? <LoadError onRetry={retry} /> : null}
      {!past && state.status === 'ready' && state.data ? (
        state.data.ok ? (
          state.data.therapists.length === 0 ? (
            <Empty />
          ) : (
            <ul className="grid gap-3">
              {state.data.therapists.map((therapist) => (
                <li key={therapist.id}>
                  <Card className="gap-3 py-4" data-testid="therapist-card">
                    <CardHeader className="px-4">
                      <CardTitle>{therapist.name}</CardTitle>
                      <CardDescription>{therapist.bio}</CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-3 px-4">
                      <div className="grid gap-1">
                        <p className="font-medium">{therapist.serviceName}</p>
                        <p className="text-sm text-muted-foreground">
                          {therapist.serviceDescription}
                        </p>
                      </div>
                      <p className="text-lg font-semibold">{formatIDR(therapist.priceIdr)}</p>
                      <Button asChild data-testid="therapist-choose">
                        <Link
                          to={`/app/pay?slot=${encodeURIComponent(slot.toISOString())}&therapist=${therapist.id}`}
                        >
                          {t.choose}
                        </Link>
                      </Button>
                    </CardContent>
                  </Card>
                </li>
              ))}
            </ul>
          )
        ) : state.data.kind === 'generic' ? (
          <LoadError onRetry={retry} />
        ) : (
          <Problem kind={state.data.kind} />
        )
      ) : null}
    </PageShell>
  );
}

function Empty() {
  const t = id.booking.results;
  return (
    <div className="grid gap-3" data-testid="results-empty">
      <p className="text-muted-foreground">{t.empty}</p>
      <Button asChild variant="outline" className="w-fit">
        <Link to="/app">{t.changeTime}</Link>
      </Button>
    </div>
  );
}

function Problem({ kind }: { kind: BookingErrorKind }) {
  return (
    <div className="grid gap-3">
      <Alert variant="destructive">
        <AlertDescription>{id.booking.errors[kind]}</AlertDescription>
      </Alert>
      <Button asChild variant="outline" className="w-fit">
        <Link to="/app">{id.booking.results.changeTime}</Link>
      </Button>
    </div>
  );
}
