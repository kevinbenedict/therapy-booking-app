import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { id } from '../../i18n/id';
import { signUpWithPassword } from './api';
import { AuthLayout } from './AuthLayout';
import { FormField } from './FormField';
import { hasErrors, validateSignup, type FieldErrors } from './validation';

export function SignupPage() {
  const t = id.auth;
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validateSignup({ name, email, password });
    setErrors(found);
    setFormError(null);
    if (hasErrors(found)) return;

    setSubmitting(true);
    const failure = await signUpWithPassword({ name: name.trim(), email: email.trim(), password });
    if (failure) {
      setFormError(t.errors[failure]);
      setSubmitting(false);
    }
    // On success the auth listener updates the session and <PublicOnly> redirects to the client home.
  }

  return (
    <AuthLayout
      title={t.signupTitle}
      description={t.signupSubtitle}
      footer={
        <>
          <span>{t.hasAccount}</span>
          <Link to="/login" className="font-medium text-primary underline underline-offset-4">
            {t.login}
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
          id="signup-name"
          label={t.name}
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          {...(errors.name ? { error: errors.name } : {})}
        />
        <FormField
          id="signup-email"
          label={t.email}
          type="email"
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          {...(errors.email ? { error: errors.email } : {})}
        />
        <FormField
          id="signup-password"
          label={t.password}
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          {...(errors.password ? { error: errors.password } : {})}
        />
        <Button type="submit" size="lg" disabled={submitting}>
          {submitting ? t.submitting : t.signup}
        </Button>
      </form>
    </AuthLayout>
  );
}
