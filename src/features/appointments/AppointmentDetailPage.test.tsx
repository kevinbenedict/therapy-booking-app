import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthContext } from '@/features/auth/auth-context';
import { id } from '../../i18n/id';
import { completeAppointment, fetchTherapistAppointment, type Appointment } from './api';
import { AppointmentDetailPage } from './AppointmentDetailPage';

vi.mock('./api', () => ({ completeAppointment: vi.fn(), fetchTherapistAppointment: vi.fn() }));

const appointment: Appointment = {
  id: 'a1',
  slotStart: new Date('2026-12-14T03:00:00Z'),
  completedAt: null,
  clientName: 'Sari',
  therapistName: 'Anindya Putri',
  serviceName: 'Totok Punggung',
  notes: null,
};

beforeEach(() => {
  window.sessionStorage.clear();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-14T03:10:00Z'));
  vi.mocked(fetchTherapistAppointment).mockReset().mockResolvedValue(appointment);
  vi.mocked(completeAppointment).mockReset().mockResolvedValue({ ok: true });
});
afterEach(() => vi.useRealTimers());

function renderPage() {
  return render(
    <AuthContext.Provider
      value={{
        status: 'signedIn',
        userId: 't1',
        profile: { id: 't1', role: 'therapist', name: 'Anindya' },
      }}
    >
      <MemoryRouter initialEntries={['/therapist/appointments/a1']}>
        <Routes>
          <Route path="/therapist/appointments/:appointmentId" element={<AppointmentDetailPage />} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe('AppointmentDetailPage', () => {
  it('shows the notice that the client reads the notes', async () => {
    renderPage();
    expect(await screen.findByText(id.detail.notice)).toBeInTheDocument();
    expect(screen.getByTestId('complete-button')).toBeDisabled();
  });

  it('completes only after confirmation, then shows the saved notes', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.type(await screen.findByTestId('notes-field'), 'Sesi lancar');
    await user.click(screen.getByTestId('complete-button'));
    expect(completeAppointment).not.toHaveBeenCalled();
    vi.mocked(fetchTherapistAppointment).mockResolvedValue({
      ...appointment,
      completedAt: new Date('2026-12-14T03:10:00Z'),
      notes: 'Sesi lancar',
    });
    await user.click(screen.getByTestId('complete-confirm'));
    expect(completeAppointment).toHaveBeenCalledWith('a1', 'Sesi lancar');
    expect(await screen.findByTestId('notes-text')).toHaveTextContent('Sesi lancar');
    expect(screen.queryByTestId('notes-field')).not.toBeInTheDocument();
  });

  it('does not offer completion before the session starts', async () => {
    vi.setSystemTime(new Date('2026-12-14T02:59:00Z'));
    renderPage();
    expect(await screen.findByText(id.detail.notStarted)).toBeInTheDocument();
    expect(screen.queryByTestId('notes-field')).not.toBeInTheDocument();
  });
});
