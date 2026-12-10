import { Check } from 'lucide-react';
import { Fragment, useCallback, useState } from 'react';
import { LoadError, SkeletonBlock } from '@/components/LoadStates';
import { PageShell } from '@/components/PageShell';
import { SaveStatus, type SaveState } from '@/components/SaveStatus';
import { Button } from '@/components/ui/button';
import { Toggle } from '@/components/ui/toggle';
import { useAuth } from '@/features/auth/useAuth';
import { formatHour, SLOT_HOURS, slotKey, WEEKDAYS } from '@/lib/slots';
import { useLoad } from '@/lib/useLoad';
import { id } from '../../i18n/id';
import { fetchAvailability, fetchTherapist, saveAvailability } from './api';

export function AvailabilityPage() {
  const t = id.availability;
  const auth = useAuth();
  const userId = auth.status === 'signedIn' ? auth.userId : '';
  // Null means there is no therapist row, so slots could not be saved.
  const load = useCallback(async () => {
    const [therapist, slots] = await Promise.all([
      fetchTherapist(userId),
      fetchAvailability(userId),
    ]);
    return therapist ? slots : null;
  }, [userId]);
  const { state, retry } = useLoad(load);

  return (
    <PageShell
      title={t.title}
      description={t.description}
      backTo="/therapist"
      backLabel={id.common.back}
      className="max-w-2xl px-3"
    >
      {state.status === 'loading' ? <SkeletonBlock /> : null}
      {state.status === 'error' ? <LoadError onRetry={retry} /> : null}
      {state.status === 'ready' ? (
        state.data ? (
          <Grid userId={userId} initial={state.data} />
        ) : (
          <p className="text-muted-foreground">{id.common.noTherapist}</p>
        )
      ) : null}
    </PageShell>
  );
}

function Grid({ userId, initial }: { userId: string; initial: Set<string> }) {
  const t = id.availability;
  const [saved, setSaved] = useState(initial);
  const [draft, setDraft] = useState(initial);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const saving = saveState === 'saving';

  const added = [...draft].filter((key) => !saved.has(key));
  const removed = [...saved].filter((key) => !draft.has(key));
  const dirty = added.length > 0 || removed.length > 0;

  function toggle(key: string, on: boolean) {
    setDraft((current) => {
      const next = new Set(current);
      if (on) next.add(key);
      else next.delete(key);
      return next;
    });
    setSaveState('idle');
  }

  async function save() {
    setSaveState('saving');
    const ok = await saveAvailability(userId, added, removed);
    if (ok) setSaved(draft);
    setSaveState(ok ? 'saved' : 'failed');
  }

  return (
    <>
      {saved.size === 0 && !dirty ? <p className="text-muted-foreground">{t.empty}</p> : null}
      <div className="overflow-x-auto">
        <div className="grid grid-cols-[2.5rem_repeat(7,minmax(2.75rem,1fr))] items-center gap-0.5">
          <span />
          {WEEKDAYS.map((weekday) => (
            <span key={weekday} aria-hidden="true" className="text-center text-sm font-medium">
              {id.weekdays[weekday].short}
            </span>
          ))}
          {SLOT_HOURS.map((hour) => (
            <Fragment key={hour}>
              <span aria-hidden="true" className="text-xs text-muted-foreground tabular-nums">
                {formatHour(hour)}
              </span>
              {WEEKDAYS.map((weekday) => {
                const key = slotKey({ weekday, hour });
                const on = draft.has(key);
                return (
                  <Toggle
                    key={key}
                    variant="outline"
                    pressed={on}
                    disabled={saving}
                    onPressedChange={(pressed) => toggle(key, pressed)}
                    aria-label={t.slotLabel(id.weekdays[weekday].long, formatHour(hour))}
                    data-testid={`slot-${key}`}
                    className="h-11 w-full min-w-0 bg-card px-0 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground data-[state=on]:hover:bg-primary/90 data-[state=on]:hover:text-primary-foreground"
                  >
                    {on ? <Check aria-hidden="true" /> : null}
                  </Toggle>
                );
              })}
            </Fragment>
          ))}
        </div>
      </div>
      <div className="sticky bottom-0 grid gap-2 bg-background py-3">
        <SaveStatus state={saveState} />
        <Button size="lg" disabled={!dirty || saving} onClick={() => void save()} data-testid="availability-save">
          {saving ? id.common.saving : id.common.save}
        </Button>
      </div>
    </>
  );
}
