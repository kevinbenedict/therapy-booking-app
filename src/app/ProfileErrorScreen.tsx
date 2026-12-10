import { LogoutButton } from '@/features/auth/LogoutButton';
import { id } from '../i18n/id';

export function ProfileErrorScreen() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-5 px-6 py-10">
      <h1 className="text-2xl font-semibold">{id.profileError.title}</h1>
      <p className="text-muted-foreground">{id.profileError.body}</p>
      <LogoutButton />
    </main>
  );
}
