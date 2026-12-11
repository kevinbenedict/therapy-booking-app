import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthContext } from '@/features/auth/auth-context';
import { id } from '../../i18n/id';
import { fetchAppointments, type Appointment } from './api';
import { ClientAppointmentsPage } from './ClientAppointmentsPage';

vi.mock('./api', () => ({
  fetchAppointments: vi.fn(),
  subscribeToAppointments: vi.fn(() => () => {}),
}));

const base = {
  clientName: 'Sari',
  therapistName: 'Anindya Putri',
  serviceName: 'Totok Punggung',
  completedAt: null,
  notes: null,
};
const appointments: Appointment[] = [
  {
    ...base,
    id: 'done',
    slotStart: new Date('2026-12-07T03:00:00Z'),
    completedAt: new Date('2026-12-07T04:00:00Z'),
    notes: 'Catatan selesai',
  },
  // Notes on an open appointment cannot happen in the database; the UI must still not show them.
  { ...base, id: 'later', slotStart: new Date('2026-12-15T03:00:00Z'), notes: 'Rahasia' },
];

beforeEach(() => {
  window.sessionStorage.clear();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-14T03:00:00Z'));
  vi.mocked(fetchAppointments).mockReset().mockResolvedValue(appointments);
});
afterEach(() => vi.useRealTimers());

function renderPage() {
  return render(
    <AuthContext.Provider
      value={{ status: 'signedIn', userId: 'c1', profile: { id: 'c1', role: 'client', name: 'Sari' } }}
    >
      <MemoryRouter>
        <ClientAppointmentsPage />
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe('ClientAppointmentsPage', () => {
  it('shows notes only for completed appointments', async () => {
    const user = userEvent.setup();
    renderPage();
    const history = await screen.findByTestId('section-completed');
    const upcoming = screen.getByTestId('section-upcoming');
    expect(within(upcoming).queryByTestId('notes-toggle')).not.toBeInTheDocument();
    await user.click(within(history).getByTestId('notes-toggle'));
    expect(screen.getByTestId('notes-text')).toHaveTextContent('Catatan selesai');
    expect(screen.queryByText('Rahasia')).not.toBeInTheDocument();
  });

  it('shows the empty state', async () => {
    vi.mocked(fetchAppointments).mockResolvedValue([]);
    renderPage();
    expect(await screen.findByText(id.appointments.empty)).toBeInTheDocument();
  });
});
