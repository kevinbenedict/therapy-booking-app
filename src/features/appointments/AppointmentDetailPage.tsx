import { Info } from 'lucide-react';
import { useCallback, useState } from 'react';
import { useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { LoadError, SkeletonBlock } from '@/components/LoadStates';
import { PageShell } from '@/components/PageShell';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/features/auth/useAuth';
import { useNow } from '@/lib/clock';
import { canComplete, getAppointmentState } from '@/lib/lifecycle';
import { useLoad } from '@/lib/useLoad';
import { id } from '../../i18n/id';
import { completeAppointment, fetchTherapistAppointment, type Appointment } from './api';
import { AppointmentCard } from './AppointmentCard';
import type { CompletionErrorKind } from './errors';

export function AppointmentDetailPage() {
  const auth = useAuth();
  const userId = auth.status === 'signedIn' ? auth.userId : '';
  const { appointmentId = '' } = useParams();
  const load = useCallback(
    () => fetchTherapistAppointment(appointmentId, userId),
    [appointmentId, userId],
  );
  const { state, retry, reload } = useLoad(load);

  return (
    <PageShell title={id.detail.title} backTo="/therapist" backLabel={id.common.back}>
      {state.status === 'loading' ? <SkeletonBlock /> : null}
      {state.status === 'error' ? <LoadError onRetry={retry} /> : null}
      {state.status === 'ready' ? (
        state.data ? (
          <Detail appointment={state.data} onChanged={reload} />
        ) : (
          <p className="text-muted-foreground">{id.detail.notFound}</p>
        )
      ) : null}
    </PageShell>
  );
}

function Detail({ appointment, onChanged }: { appointment: Appointment; onChanged: () => void }) {
  const t = id.detail;
  const now = useNow();
  const state = getAppointmentState(appointment, now);

  return (
    <>
      <AppointmentCard appointment={appointment} state={state} title={appointment.clientName} />
      {state === 'booked' ? <p className="text-muted-foreground">{t.notStarted}</p> : null}
      {canComplete(state) ? (
        <CompletionForm appointmentId={appointment.id} onChanged={onChanged} />
      ) : null}
      {state === 'completed' && appointment.notes ? (
        <section className="grid gap-2">
          <h2 className="font-medium">{t.notesLabel}</h2>
          <p
            className="rounded-md bg-muted p-3 text-sm whitespace-pre-wrap"
            data-testid="notes-text"
          >
            {appointment.notes}
          </p>
        </section>
      ) : null}
    </>
  );
}

function CompletionForm(props: { appointmentId: string; onChanged: () => void }) {
  const t = id.detail;
  const [notes, setNotes] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<CompletionErrorKind | null>(null);

  async function save() {
    setSaving(true);
    setError(null);
    const result = await completeAppointment(props.appointmentId, notes);
    setConfirming(false);
    if (result.ok) {
      toast.success(t.done);
      props.onChanged(); // Stays locked until the completed appointment replaces this form.
      return;
    }
    if (result.kind === 'alreadyCompleted') {
      toast.error(t.errors.alreadyCompleted);
      props.onChanged();
      return;
    }
    setError(result.kind);
    setSaving(false);
  }

  return (
    <div className="grid gap-3">
      <Label htmlFor="session-notes">{t.notesLabel}</Label>
      <Textarea
        id="session-notes"
        rows={6}
        value={notes}
        disabled={saving}
        onChange={(event) => setNotes(event.target.value)}
        data-testid="notes-field"
      />
      <Alert role="note">
        <Info aria-hidden="true" />
        <AlertDescription>{t.notice}</AlertDescription>
      </Alert>
      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{t.errors[error]}</AlertDescription>
        </Alert>
      ) : null}
      <Button
        size="lg"
        className="h-11"
        disabled={saving || notes.trim() === ''}
        onClick={() => setConfirming(true)}
        data-testid="complete-button"
      >
        {saving ? id.common.saving : t.finish}
      </Button>
      <Dialog open={confirming} onOpenChange={(open) => !saving && setConfirming(open)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t.confirmTitle}</DialogTitle>
            <DialogDescription>{t.confirmBody}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              className="h-11"
              disabled={saving}
              onClick={() => void save()}
              data-testid="complete-confirm"
            >
              {saving ? id.common.saving : t.confirm}
            </Button>
            <Button
              variant="outline"
              className="h-11"
              disabled={saving}
              onClick={() => setConfirming(false)}
            >
              {t.cancel}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
