import { Route, Routes } from 'react-router-dom';
import { AppointmentDetailPage } from '@/features/appointments/AppointmentDetailPage';
import { CalendarPage } from '@/features/appointments/CalendarPage';
import { ClientAppointmentsPage } from '@/features/appointments/ClientAppointmentsPage';
import { LoginPage } from '@/features/auth/LoginPage';
import { SignupPage } from '@/features/auth/SignupPage';
import { ConfirmationPage } from '@/features/booking/ConfirmationPage';
import { PayPage } from '@/features/booking/PayPage';
import { ResultsPage } from '@/features/booking/ResultsPage';
import { SearchPage } from '@/features/booking/SearchPage';
import { AvailabilityPage } from '@/features/therapist/AvailabilityPage';
import { ProfilePage } from '@/features/therapist/ProfilePage';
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
        <Route index element={<SearchPage />} />
        <Route path="appointments" element={<ClientAppointmentsPage />} />
        <Route path="results" element={<ResultsPage />} />
        <Route path="pay" element={<PayPage />} />
        <Route path="confirmation/:appointmentId" element={<ConfirmationPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      <Route path="/therapist" element={<RequireRole role="therapist" />}>
        <Route index element={<TherapistHomePage />} />
        <Route path="calendar" element={<CalendarPage />} />
        <Route path="appointments/:appointmentId" element={<AppointmentDetailPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="availability" element={<AvailabilityPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
