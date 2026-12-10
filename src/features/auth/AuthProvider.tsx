import { useEffect, useRef, useState, type ReactNode } from 'react';
import { supabase } from '@/lib/supabase';
import { fetchProfile } from './api';
import { AuthContext } from './auth-context';
import type { AuthState } from './types';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'loading' });
  const loadedUserId = useRef<string | null>(null);

  useEffect(() => {
    let active = true;

    async function sync(userId: string | null) {
      if (userId === null) {
        loadedUserId.current = null;
        if (active) setState({ status: 'signedOut' });
        return;
      }
      // Same user (token refresh, tab focus): keep the current state.
      if (loadedUserId.current === userId) return;

      const profile = await fetchProfile(userId);
      if (!active) return;
      if (profile) {
        loadedUserId.current = userId;
        setState({ status: 'signedIn', userId, profile });
      } else {
        loadedUserId.current = null;
        setState({ status: 'error' });
      }
    }

    // INITIAL_SESSION fires on subscribe, so this also handles the first page load.
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      // Defer: calling Supabase from inside this callback can deadlock the auth client.
      setTimeout(() => {
        void sync(session?.user.id ?? null);
      }, 0);
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}
