import { Link } from 'react-router-dom';
import { getAppointmentState } from '@/lib/lifecycle';
import type { Appointment } from './api';
import { AppointmentCard } from './AppointmentCard';

/** A therapist's appointment, linking to its detail screen. */
export function TherapistAppointmentLink(props: { appointment: Appointment; now: Date }) {
  const state = getAppointmentState(props.appointment, props.now);
  return (
    <Link
      to={`/therapist/appointments/${props.appointment.id}`}
      className="block rounded-xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <AppointmentCard
        appointment={props.appointment}
        state={state}
        title={props.appointment.clientName}
        {...(state === 'awaiting' ? { className: 'border-destructive' } : {})}
      />
    </Link>
  );
}
