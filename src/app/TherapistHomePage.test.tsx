import { act, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Toaster } from '@/components/ui/sonner';
import {
  fetchAppointments,
  subscribeToAppointments,
  type Appointment,
} from '@/features/appointments/api';
import { AuthContext } from '@/features/auth/auth-context';
import { id } from '../i18n/id';
import { TherapistHomePage } from './TherapistHomePage';

vi.mock('@/features/appointments/api', () => ({
  fetchAppointments: vi.fn(),
  subscribeToAppointments: vi.fn(() => () => {}),
}));

const booking = (appointmentId: string, iso: string): Appointment => ({
  id: appointmentId,
  slotStart: new Date(iso),
  completedAt: null,
  clientName: `Klien ${appointmentId}`,
  therapistName: 'Anindya',
  serviceName: 'Totok Punggung',
  notes: null,
});

beforeEach(() => {
  window.sessionStorage.clear();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-14T03:00:00Z'));
  vi.mocked(fetchAppointments)
    .mockReset()
    .mockResolvedValue([booking('lama', '2026-12-13T03:00:00Z')]);
});
afterEach(() => vi.useRealTimers());

describe('TherapistHomePage', () => {
  it('flags unfinished sessions and shows a new booking live with a toast', async () => {
    render(
      <AuthContext.Provider
        value={{
          status: 'signedIn',
          userId: 't1',
          profile: { id: 't1', role: 'therapist', name: 'Anindya' },
        }}
      >
        <MemoryRouter>
          <TherapistHomePage />
          <Toaster />
        </MemoryRouter>
      </AuthContext.Provider>,
    );
    const awaiting = await screen.findByTestId('section-awaiting');
    expect(within(awaiting).getByText('Klien lama')).toBeInTheDocument();

    vi.mocked(fetchAppointments).mockResolvedValue([booking('baru', '2026-12-15T03:00:00Z')]);
    const options = vi.mocked(subscribeToAppointments).mock.lastCall?.[0];
    expect(options).toMatchObject({ column: 'therapist_id', userId: 't1', event: 'INSERT' });
    act(() => options?.onEvent());

    expect(await screen.findByText(id.appointments.newBooking)).toBeInTheDocument();
    expect(await screen.findByText('Klien baru')).toBeInTheDocument();
  });
});
