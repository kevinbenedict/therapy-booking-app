import { LogoutButton } from '@/features/auth/LogoutButton';
import { useAuth } from '@/features/auth/useAuth';
import { id } from '../i18n/id';

// Placeholder. The booking flow arrives in M3.
export function ClientHomePage() {
  const auth = useAuth();
  const name = auth.status === 'signedIn' ? auth.profile.name : '';
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-5 px-6 py-10">
      <h1 className="text-2xl font-semibold">{id.clientHome.title}</h1>
      <p data-testid="greeting">{id.clientHome.greeting(name)}</p>
      <p className="text-muted-foreground">{id.clientHome.placeholder}</p>
      <LogoutButton />
    </main>
  );
}
