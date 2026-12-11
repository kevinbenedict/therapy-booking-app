import { Navigate, Outlet } from 'react-router-dom';
import { roleHome } from '@/features/auth/roles';
import type { AppRole } from '@/features/auth/types';
import { useAuth } from '@/features/auth/useAuth';
import { DemoClockControl } from '@/features/appointments/DemoClockControl';
import { env } from '@/lib/env';
import { LoadingScreen } from './LoadingScreen';
import { ProfileErrorScreen } from './ProfileErrorScreen';

// UI routing only. The database (RLS) is the real gatekeeper for every rule.

/** Only signed-in users with this role may see the nested routes. */
export function RequireRole({ role }: { role: AppRole }) {
  const auth = useAuth();
  if (auth.status === 'loading') return <LoadingScreen />;
  if (auth.status === 'signedOut') return <Navigate to="/login" replace />;
  if (auth.status === 'error') return <ProfileErrorScreen />;
  if (auth.profile.role !== role) return <Navigate to={roleHome(auth.profile.role)} replace />;
  return (
    <>
      <Outlet />
      {env.demoMode ? <DemoClockControl /> : null}
    </>
  );
}

/** Login and signup: signed-in users go to their own home instead. */
export function PublicOnly() {
  const auth = useAuth();
  if (auth.status === 'loading') return <LoadingScreen />;
  if (auth.status === 'error') return <ProfileErrorScreen />;
  if (auth.status === 'signedIn') return <Navigate to={roleHome(auth.profile.role)} replace />;
  return <Outlet />;
}

/** `/` sends everyone to the right place. */
export function RootRedirect() {
  const auth = useAuth();
  if (auth.status === 'loading') return <LoadingScreen />;
  if (auth.status === 'error') return <ProfileErrorScreen />;
  if (auth.status === 'signedIn') return <Navigate to={roleHome(auth.profile.role)} replace />;
  return <Navigate to="/login" replace />;
}
