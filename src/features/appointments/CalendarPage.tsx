import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useCallback, useState } from 'react';
import { LoadError, SkeletonBlock } from '@/components/LoadStates';
import { PageShell } from '@/components/PageShell';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/features/auth/useAuth';
import { useNow } from '@/lib/clock';
import {
  addDaysToKey,
  formatWibShortDate,
  isoWeekday,
  slotStartUtc,
  weekDateKeys,
  wibDateKey,
} from '@/lib/time';
import { useLoad } from '@/lib/useLoad';
import { id } from '../../i18n/id';
import { fetchAppointments, type Appointment } from './api';
import { TherapistAppointmentLink } from './TherapistAppointmentLink';
import { useLiveAppointments } from './useLiveAppointments';

export function CalendarPage() {
  const auth = useAuth();
  const userId = auth.status === 'signedIn' ? auth.userId : '';
  const load = useCallback(() => fetchAppointments('therapist_id', userId), [userId]);
  const { state, retry, reload } = useLoad(load);
  useLiveAppointments({ column: 'therapist_id', userId, event: 'INSERT', reload });

  return (
    <PageShell
      title={id.weekView.title}
      backTo="/therapist"
      backLabel={id.common.back}
      className="max-w-2xl px-3"
    >
      {state.status === 'loading' ? <SkeletonBlock /> : null}
      {state.status === 'error' ? <LoadError onRetry={retry} /> : null}
      {state.status === 'ready' ? <Week appointments={state.data} /> : null}
    </PageShell>
  );
}

// Week view: one tab per day (Monday first), so it stays readable at 390px.
function Week({ appointments }: { appointments: Appointment[] }) {
  const t = id.weekView;
  const now = useNow();
  const [weekOffset, setWeekOffset] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);

  const todayKey = wibDateKey(now);
  const days = weekDateKeys(addDaysToKey(todayKey, weekOffset * 7));
  const on = (dateKey: string) =>
    appointments.filter((appointment) => wibDateKey(appointment.slotStart) === dateKey);
  const fallback = days.includes(todayKey)
    ? todayKey
    : (days.find((day) => on(day).length > 0) ?? days[0] ?? todayKey);
  const selected = picked && days.includes(picked) ? picked : fallback;
  const noon = (dateKey: string) => slotStartUtc(dateKey, 12);
  const first = days[0] ?? todayKey;
  const last = days[6] ?? todayKey;

  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-between gap-2">
        <Button
          variant="outline"
          size="icon"
          className="size-11"
          aria-label={t.previousWeek}
          onClick={() => setWeekOffset((n) => n - 1)}
        >
          <ChevronLeft aria-hidden="true" />
        </Button>
        <p className="font-medium">
          {formatWibShortDate(noon(first))} – {formatWibShortDate(noon(last))}
        </p>
        <Button
          variant="outline"
          size="icon"
          className="size-11"
          aria-label={t.nextWeek}
          onClick={() => setWeekOffset((n) => n + 1)}
        >
          <ChevronRight aria-hidden="true" />
        </Button>
      </div>
      <Tabs value={selected} onValueChange={setPicked}>
        <TabsList
          className="h-auto! w-full"
        >
          {days.map((day) => {
            const weekday = isoWeekday(noon(day)) as keyof typeof id.weekdays;
            const count = on(day).length;
            return (
              <TabsTrigger
                key={day}
                value={day}
                className="min-w-0 min-h-11 flex-col px-0 py-1"
                aria-label={t.dayLabel(
                  id.weekdays[weekday].long,
                  formatWibShortDate(noon(day)),
                  count,
                )}
                data-testid={`calendar-day-${day}`}
              >
                <span className="text-xs">{id.weekdays[weekday].short}</span>
                <span className="tabular-nums">{Number(day.slice(8))}</span>
                <span
                  aria-hidden="true"
                  className={`size-1.5 rounded-full ${count > 0 ? 'bg-primary' : 'bg-transparent'}`}
                />
              </TabsTrigger>
            );
          })}
        </TabsList>
        <TabsContent value={selected} className="grid gap-3">
          {on(selected).length === 0 ? (
            <p className="text-muted-foreground">{t.emptyDay}</p>
          ) : (
            on(selected).map((appointment) => (
              <TherapistAppointmentLink key={appointment.id} appointment={appointment} now={now} />
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
