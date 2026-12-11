import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthContext } from '@/features/auth/auth-context';
import { LocationDisplay } from '@/test/LocationDisplay';
import { id } from '../../i18n/id';
import { SearchPage } from './SearchPage';

vi.mock('@/features/auth/api', () => ({ signOut: vi.fn() }));

function renderPage() {
  return render(
    <AuthContext.Provider
      value={{
        status: 'signedIn',
        userId: 'c1',
        profile: { id: 'c1', role: 'client', name: 'Sari' },
      }}
    >
      <MemoryRouter initialEntries={['/app']}>
        <Routes>
          <Route path="/app" element={<SearchPage />} />
          <Route path="/app/results" element={<LocationDisplay />} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

// Only Date is faked so user-event keeps working.
function freezeAt(iso: string) {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(iso));
}

beforeEach(() => window.sessionStorage.clear());
afterEach(() => vi.useRealTimers());

describe('SearchPage', () => {
  it('disables slots that have already started and keeps later ones enabled', () => {
    freezeAt('2026-12-14T03:30:00Z'); // Monday 10:30 WIB
    renderPage();
    expect(screen.getByTestId('booking-slot-8')).toBeDisabled();
    expect(screen.getByTestId('booking-slot-10')).toBeDisabled();
    expect(screen.getByTestId('booking-slot-11')).toBeEnabled();
    expect(screen.getByTestId('booking-slot-17')).toBeEnabled();
    expect(screen.getByTestId('date-trigger')).toHaveTextContent('Senin, 14 Desember 2026');
  });

  it('defaults to tomorrow when no slot is left today', () => {
    freezeAt('2026-12-14T10:30:00Z'); // 17:30 WIB
    renderPage();
    expect(screen.getByTestId('date-trigger')).toHaveTextContent('Selasa, 15 Desember 2026');
    expect(screen.getByTestId('booking-slot-8')).toBeEnabled();
  });

  it('needs a slot before searching, then opens the results for that slot', async () => {
    freezeAt('2026-12-14T03:30:00Z');
    const user = userEvent.setup();
    renderPage();
    expect(screen.getByTestId('search-submit')).toBeDisabled();
    await user.click(screen.getByTestId('booking-slot-11'));
    expect(screen.getByTestId('booking-slot-11')).toHaveAttribute('aria-pressed', 'true');
    await user.click(screen.getByTestId('search-submit'));
    expect(screen.getByTestId('location')).toHaveTextContent(
      '/app/results?slot=2026-12-14T04%3A00%3A00.000Z',
    );
  });

  it('greets the client', () => {
    freezeAt('2026-12-14T03:30:00Z');
    renderPage();
    expect(screen.getByTestId('greeting')).toHaveTextContent(id.clientHome.greeting('Sari'));
  });
});
