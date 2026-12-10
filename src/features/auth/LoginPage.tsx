import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { id } from '../../i18n/id';
import { signInWithPassword } from './api';
import { AuthLayout } from './AuthLayout';
import { FormField } from './FormField';
import { hasErrors, validateLogin, type FieldErrors } from './validation';

export function LoginPage() {
  const t = id.auth;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validateLogin({ email, password });
    setErrors(found);
    setFormError(null);
    if (hasErrors(found)) return;

    setSubmitting(true);
    const failure = await signInWithPassword(email.trim(), password);
    if (failure) {
      setFormError(t.errors[failure]);
      setSubmitting(false);
    }
    // On success the auth listener updates the session and <PublicOnly> redirects by role.
    // The button stays disabled until then to avoid a double submit.
  }

  return (
    <AuthLayout
      title={t.loginTitle}
      description={t.loginSubtitle}
      footer={
        <>
          <span>{t.noAccount}</span>
          <Link to="/signup" className="font-medium text-primary underline underline-offset-4">
            {t.signup}
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="grid gap-4">
        {formError ? (
          <Alert variant="destructive">
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        ) : null}
        <FormField
          id="login-email"
          label={t.email}
          type="email"
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          {...(errors.email ? { error: errors.email } : {})}
        />
        <FormField
          id="login-password"
          label={t.password}
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          {...(errors.password ? { error: errors.password } : {})}
        />
        <Button type="submit" size="lg" disabled={submitting}>
          {submitting ? t.submitting : t.login}
        </Button>
      </form>
    </AuthLayout>
  );
}
