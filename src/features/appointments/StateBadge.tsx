import { Badge } from '@/components/ui/badge';
import type { AppointmentState } from '@/lib/lifecycle';
import { cn } from '@/lib/utils';
import { id } from '../../i18n/id';

const styles: Record<AppointmentState, string> = {
  booked: 'bg-secondary text-secondary-foreground',
  ongoing: 'bg-primary text-primary-foreground',
  awaiting: 'border-destructive bg-card text-destructive',
  completed: 'border-border bg-card text-muted-foreground',
};

export function StateBadge({ state }: { state: AppointmentState }) {
  return (
    <Badge className={cn(styles[state])} data-testid="state-badge" data-state={state}>
      {id.appointments.states[state]}
    </Badge>
  );
}
