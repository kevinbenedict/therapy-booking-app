import { CalendarCheck, CalendarDays, Search } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { LogoutButton } from '@/features/auth/LogoutButton';
import { useAuth } from '@/features/auth/useAuth';
import { useNow } from '@/lib/clock';
import {
  buildDaySlots,
  calendarDateToKey,
  firstBookableDateKey,
  formatSlotRange,
  formatWibDate,
  isSlotInFuture,
  keyToCalendarDate,
  slotStartUtc,
  wibDateKey,
} from '@/lib/time';
import { id } from '../../i18n/id';

// Booking search (spec 9.1, /app): pick a date and an hourly slot, then search.
export function SearchPage() {
  const t = id.booking.search;
  const auth = useAuth();
  const name = auth.status === 'signedIn' ? auth.profile.name : '';
  const navigate = useNavigate();
  const now = useNow();

  const [dateKey, setDateKey] = useState(() => firstBookableDateKey(now));
  const [hour, setHour] = useState<number | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  const slots = buildDaySlots(dateKey);
  // The clock moves, so a slot picked earlier may have started by now.
  const selectedHour = slots.some((s) => s.hour === hour && isSlotInFuture(s.start, now))
    ? hour
    : null;
  const todayKey = wibDateKey(now);

  function search() {
    if (selectedHour === null) return;
    const slot = slotStartUtc(dateKey, selectedHour);
    navigate(`/app/results?slot=${encodeURIComponent(slot.toISOString())}`);
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-5 px-4 py-6">
      <header className="grid gap-1">
        <h1 className="text-2xl font-semibold">{id.clientHome.title}</h1>
        <p data-testid="greeting" className="text-muted-foreground">
          {id.clientHome.greeting(name)}
        </p>
        <p className="text-muted-foreground">{t.subtitle}</p>
      </header>

      <section className="grid gap-2">
        <h2 className="text-sm font-medium">{t.date}</h2>
        <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
          <PopoverTrigger asChild>
            <Button variant="outline" className="justify-start" data-testid="date-trigger">
              <CalendarDays aria-hidden="true" />
              {formatWibDate(slotStartUtc(dateKey, 12))}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-2" align="start">
            <Calendar
              mode="single"
              selected={keyToCalendarDate(dateKey)}
              defaultMonth={keyToCalendarDate(dateKey)}
              disabled={{ before: keyToCalendarDate(todayKey) }}
              onSelect={(date) => {
                if (!date) return;
                setDateKey(calendarDateToKey(date));
                setHour(null);
                setPickerOpen(false);
              }}
            />
          </PopoverContent>
        </Popover>
      </section>

      <section className="grid gap-2">
        <h2 className="text-sm font-medium">{t.slots}</h2>
        <div className="grid grid-cols-2 gap-2">
          {slots.map((slot) => (
            <Button
              key={slot.hour}
              variant={selectedHour === slot.hour ? 'default' : 'outline'}
              disabled={!isSlotInFuture(slot.start, now)}
              aria-pressed={selectedHour === slot.hour}
              onClick={() => setHour(slot.hour)}
              data-testid={`booking-slot-${slot.hour}`}
              className="tabular-nums"
            >
              {formatSlotRange(slot.start)}
            </Button>
          ))}
        </div>
      </section>

      <Button size="lg" disabled={selectedHour === null} onClick={search} data-testid="search-submit">
        <Search aria-hidden="true" />
        {t.submit}
      </Button>

      <Button asChild variant="secondary" className="h-11">
        <Link to="/app/appointments">
          <CalendarCheck aria-hidden="true" />
          {id.clientHome.appointmentsLink}
        </Link>
      </Button>

      <LogoutButton />
    </main>
  );
}
