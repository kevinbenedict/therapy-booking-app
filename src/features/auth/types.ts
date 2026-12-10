export type AppRole = 'client' | 'therapist';

export type Profile = { id: string; role: AppRole; name: string };

export type AuthState =
  | { status: 'loading' }
  | { status: 'signedOut' }
  | { status: 'signedIn'; userId: string; profile: Profile }
  // Signed in, but the profile could not be loaded.
  | { status: 'error' };
