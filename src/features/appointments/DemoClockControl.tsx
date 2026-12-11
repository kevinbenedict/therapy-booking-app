import { Clock } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { advanceClock, getNow, getOffsetMs, jumpTo, resetOffset, useNow } from '@/lib/clock';
import { formatWibDate, formatWibTime } from '@/lib/time';
import { id } from '../../i18n/id';
import { fetchNextSlotStart } from './api';

const HOUR_MS = 60 * 60 * 1000;

/** Demo-only simulate-time control. Rendered only when VITE_DEMO_MODE is 'true'. */
export function DemoClockControl() {
  const t = id.demoClock;
  const now = useNow();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  function run(action: () => void) {
    setMessage(null);
    action();
  }

  async function jumpNext() {
    setMessage(null);
    setBusy(true);
    try {
      const next = await fetchNextSlotStart(getNow());
      if (next) jumpTo(next);
      else setMessage(t.noNext);
    } catch {
      setMessage(id.common.error);
    }
    setBusy(false);
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant={getOffsetMs() === 0 ? 'secondary' : 'default'}
          size="icon"
          className="fixed top-3 right-3 z-40 size-11 rounded-full shadow-md"
          aria-label={t.open}
          data-testid="demo-clock"
        >
          <Clock aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="grid gap-2">
        <p className="font-medium">{t.title}</p>
        <p className="text-sm text-muted-foreground tabular-nums" data-testid="demo-clock-now">
          {formatWibDate(now)}, {formatWibTime(now)}
        </p>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" className="h-11" onClick={() => run(() => advanceClock(HOUR_MS))}>
            {t.plusHour}
          </Button>
          <Button
            variant="outline"
            className="h-11"
            onClick={() => run(() => advanceClock(24 * HOUR_MS))}
          >
            {t.plusDay}
          </Button>
        </div>
        <Button className="h-11" disabled={busy} onClick={() => void jumpNext()}>
          {t.jumpNext}
        </Button>
        <Button variant="ghost" className="h-11" onClick={() => run(resetOffset)}>
          {t.reset}
        </Button>
        {message ? (
          <p role="status" className="text-sm text-muted-foreground">
            {message}
          </p>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}
