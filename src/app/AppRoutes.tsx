import { Route, Routes } from 'react-router-dom';
import { LoginPage } from '@/features/auth/LoginPage';
import { SignupPage } from '@/features/auth/SignupPage';
import { ClientHomePage } from './ClientHomePage';
import { HealthPage } from './HealthPage';
import { NotFoundPage } from './NotFoundPage';
import { PublicOnly, RequireRole, RootRedirect } from './guards';
import { TherapistHomePage } from './TherapistHomePage';

// Role trees: /app/* is for clients, /therapist/* for therapists. A wrong-role visitor is
// redirected to their own home by <RequireRole> before any nested route (even an unknown one) renders.
export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/health" element={<HealthPage />} />

      <Route element={<PublicOnly />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
      </Route>

      <Route path="/app" element={<RequireRole role="client" />}>
        <Route index element={<ClientHomePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      <Route path="/therapist" element={<RequireRole role="therapist" />}>
        <Route index element={<TherapistHomePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
