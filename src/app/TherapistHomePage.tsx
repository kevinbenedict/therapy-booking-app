import { CalendarClock, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { LogoutButton } from '@/features/auth/LogoutButton';
import { useAuth } from '@/features/auth/useAuth';
import { id } from '../i18n/id';

// Appointments arrive in M4.
export function TherapistHomePage() {
  const auth = useAuth();
  const name = auth.status === 'signedIn' ? auth.profile.name : '';
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-5 px-6 py-10">
      <h1 className="text-2xl font-semibold">{id.therapistHome.title}</h1>
      <p data-testid="greeting">{id.therapistHome.greeting(name)}</p>
      <p className="text-muted-foreground">{id.therapistHome.placeholder}</p>
      <nav className="grid gap-3">
        <Button asChild size="lg">
          <Link to="/therapist/profile">
            <UserRound aria-hidden="true" />
            {id.therapistHome.profileLink}
          </Link>
        </Button>
        <Button asChild size="lg" variant="secondary">
          <Link to="/therapist/availability">
            <CalendarClock aria-hidden="true" />
            {id.therapistHome.availabilityLink}
          </Link>
        </Button>
      </nav>
      <LogoutButton />
    </main>
  );
}
