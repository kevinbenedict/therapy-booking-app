import { Route, Routes } from 'react-router-dom';
import { HealthPage } from './HealthPage';
import { HomePage } from './HomePage';
import { NotFoundPage } from './NotFoundPage';

// Role-based route trees (/app/* for clients, /therapist/* for therapists) arrive in M1.
export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/health" element={<HealthPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
