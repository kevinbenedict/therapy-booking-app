import type { ReactNode } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import type { AppointmentState } from '@/lib/lifecycle';
import { formatSlotRange, formatWibDate } from '@/lib/time';
import { cn } from '@/lib/utils';
import type { Appointment } from './api';
import { StateBadge } from './StateBadge';

export function AppointmentCard(props: {
  appointment: Appointment;
  state: AppointmentState;
  /** The other party: therapist name for clients, client name for therapists. */
  title: string;
  className?: string;
  children?: ReactNode;
}) {
  const { appointment, state } = props;
  return (
    <Card
      className={cn('gap-3 py-4', props.className)}
      data-testid="appointment-card"
      data-appointment-id={appointment.id}
    >
      <CardContent className="grid gap-2 px-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-medium">{props.title}</p>
          <StateBadge state={state} />
        </div>
        <p className="text-sm text-muted-foreground">{appointment.serviceName}</p>
        <p className="text-sm tabular-nums">
          {formatWibDate(appointment.slotStart)}, {formatSlotRange(appointment.slotStart)}
        </p>
        {props.children}
      </CardContent>
    </Card>
  );
}
