import { supabase } from '@/lib/supabase';
import { mapAuthError, type AuthErrorKind } from './errors';
import type { AppRole, Profile } from './types';

// Returns null on success, or the kind of failure.
export async function signInWithPassword(email: string, password: string): Promise<AuthErrorKind | null> {
  try {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return error ? mapAuthError(error) : null;
  } catch {
    return 'generic';
  }
}

// Sign-up always creates a client; the database trigger ignores any role. Only `name` is sent as metadata.
export async function signUpWithPassword(input: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthErrorKind | null> {
  try {
    const { data, error } = await supabase.auth.signUp({
      email: input.email,
      password: input.password,
      options: { data: { name: input.name } },
    });
    if (error) return mapAuthError(error);
    // No session means Supabase still requires email confirmation (it must be switched off).
    if (!data.session) return 'confirmationRequired';
    return null;
  } catch {
    return 'generic';
  }
}

export async function signOut(): Promise<void> {
  await supabase.auth.signOut();
}

function isRole(value: unknown): value is AppRole {
  return value === 'client' || value === 'therapist';
}

export async function fetchProfile(userId: string): Promise<Profile | null> {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, role, name')
      .eq('id', userId)
      .maybeSingle();
    if (error || !data || !isRole(data.role)) return null;
    return { id: data.id, role: data.role, name: data.name };
  } catch {
    return null;
  }
}
