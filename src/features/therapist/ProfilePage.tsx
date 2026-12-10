import { useCallback, useState, type FormEvent } from 'react';
import { LoadError, SkeletonBlock } from '@/components/LoadStates';
import { PageShell } from '@/components/PageShell';
import { SaveStatus, type SaveState } from '@/components/SaveStatus';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { FormField } from '@/features/auth/FormField';
import { useAuth } from '@/features/auth/useAuth';
import { formatIDR } from '@/lib/format';
import { useLoad } from '@/lib/useLoad';
import { id } from '../../i18n/id';
import { fetchTherapist, updateTherapist, type TherapistDetails } from './api';
import { parseProfile, type ProfileErrors, type ProfileForm } from './validation';

export function ProfilePage() {
  const t = id.therapistProfile;
  const auth = useAuth();
  const userId = auth.status === 'signedIn' ? auth.userId : '';
  const load = useCallback(() => fetchTherapist(userId), [userId]);
  const { state, retry } = useLoad(load);

  return (
    <PageShell
      title={t.title}
      description={t.description}
      backTo="/therapist"
      backLabel={id.common.back}
    >
      {state.status === 'loading' ? <SkeletonBlock /> : null}
      {state.status === 'error' ? <LoadError onRetry={retry} /> : null}
      {state.status === 'ready' ? (
        state.data ? (
          <Form userId={userId} initial={state.data} />
        ) : (
          <p className="text-muted-foreground">{id.common.noTherapist}</p>
        )
      ) : null}
    </PageShell>
  );
}

function Form({ userId, initial }: { userId: string; initial: TherapistDetails }) {
  const t = id.therapistProfile;
  const [form, setForm] = useState<ProfileForm>({
    bio: initial.bio,
    serviceName: initial.serviceName,
    serviceDescription: initial.serviceDescription,
    price: String(initial.priceIdr),
  });
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const saving = saveState === 'saving';

  function set(field: keyof ProfileForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setSaveState('idle');
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = parseProfile(form);
    if ('errors' in result) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    setSaveState('saving');
    const ok = await updateTherapist(userId, result.details);
    setSaveState(ok ? 'saved' : 'failed');
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="profile-bio">{t.bio}</Label>
        <Textarea
          id="profile-bio"
          rows={4}
          value={form.bio}
          disabled={saving}
          onChange={(e) => set('bio', e.target.value)}
        />
      </div>
      <FormField
        id="profile-service-name"
        label={t.serviceName}
        value={form.serviceName}
        disabled={saving}
        onChange={(e) => set('serviceName', e.target.value)}
        {...(errors.serviceName ? { error: errors.serviceName } : {})}
      />
      <div className="grid gap-2">
        <Label htmlFor="profile-service-description">{t.serviceDescription}</Label>
        <Textarea
          id="profile-service-description"
          rows={4}
          value={form.serviceDescription}
          disabled={saving}
          onChange={(e) => set('serviceDescription', e.target.value)}
        />
      </div>
      <div className="grid gap-2">
        <FormField
          id="profile-price"
          label={t.price}
          inputMode="numeric"
          value={form.price}
          disabled={saving}
          onChange={(e) => set('price', e.target.value)}
          {...(errors.price ? { error: errors.price } : {})}
        />
        {/^\d+$/.test(form.price) ? (
          <p className="text-sm text-muted-foreground" data-testid="price-preview">
            {formatIDR(Number(form.price))}
          </p>
        ) : null}
      </div>
      <SaveStatus state={saveState} />
      <Button type="submit" size="lg" disabled={saving} data-testid="profile-save">
        {saving ? id.common.saving : id.common.save}
      </Button>
    </form>
  );
}
