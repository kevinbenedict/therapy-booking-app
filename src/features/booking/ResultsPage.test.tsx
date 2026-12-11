import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { formatIDR } from '@/lib/format';
import { LocationDisplay } from '@/test/LocationDisplay';
import { id } from '../../i18n/id';
import { searchTherapists } from './api';
import { ResultsPage } from './ResultsPage';

vi.mock('./api', () => ({ searchTherapists: vi.fn() }));

const FUTURE = '2026-12-14T04:00:00.000Z'; // 11:00 WIB
const PAST = '2026-12-14T02:00:00.000Z'; // 09:00 WIB

const citra = {
  id: 't3',
  name: 'Citra Maharani',
  bio: 'Terapis berpengalaman.',
  serviceName: 'Totok Punggung',
  serviceDescription: 'Meredakan nyeri punggung.',
  priceIdr: 350000,
};

function renderAt(entry: string | { pathname: string; search: string; state: unknown }) {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path="/app/results" element={<ResultsPage />} />
        <Route path="/app" element={<div data-testid="search-route" />} />
        <Route path="/app/pay" element={<LocationDisplay />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  window.sessionStorage.clear();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-14T03:30:00Z')); // 10:30 WIB
  vi.mocked(searchTherapists).mockReset();
});
afterEach(() => vi.useRealTimers());

describe('ResultsPage', () => {
  it('lists the available therapists with service and price', async () => {
    vi.mocked(searchTherapists).mockResolvedValue({ ok: true, therapists: [citra] });
    renderAt(`/app/results?slot=${encodeURIComponent(FUTURE)}`);
    const card = await screen.findByTestId('therapist-card');
    expect(card).toHaveTextContent('Citra Maharani');
    expect(card).toHaveTextContent('Totok Punggung');
    expect(card).toHaveTextContent(formatIDR(350000));
    expect(searchTherapists).toHaveBeenCalledWith(new Date(FUTURE));
  });

  it('goes to payment with the chosen therapist', async () => {
    vi.mocked(searchTherapists).mockResolvedValue({ ok: true, therapists: [citra] });
    const user = userEvent.setup();
    renderAt(`/app/results?slot=${encodeURIComponent(FUTURE)}`);
    await user.click(await screen.findByTestId('therapist-choose'));
    expect(screen.getByTestId('location')).toHaveTextContent(
      `/app/pay?slot=${encodeURIComponent(FUTURE)}&therapist=t3`,
    );
  });

  it('shows the empty state when nobody is available', async () => {
    vi.mocked(searchTherapists).mockResolvedValue({ ok: true, therapists: [] });
    renderAt(`/app/results?slot=${encodeURIComponent(FUTURE)}`);
    expect(await screen.findByTestId('results-empty')).toHaveTextContent(id.booking.results.empty);
    expect(screen.queryByTestId('therapist-card')).not.toBeInTheDocument();
  });

  it('shows the past-slot message without asking the server', () => {
    renderAt(`/app/results?slot=${encodeURIComponent(PAST)}`);
    expect(screen.getByRole('alert')).toHaveTextContent(id.booking.errors.invalidSlot);
    expect(searchTherapists).not.toHaveBeenCalled();
  });

  it('shows the reason when the payment screen sent the client back', async () => {
    vi.mocked(searchTherapists).mockResolvedValue({ ok: true, therapists: [] });
    renderAt({
      pathname: '/app/results',
      search: `?slot=${encodeURIComponent(FUTURE)}`,
      state: { notice: 'slotTaken' },
    });
    expect(await screen.findByTestId('results-notice')).toHaveTextContent(
      id.booking.errors.slotTaken,
    );
  });

  it('shows a generic error with retry, never raw text', async () => {
    vi.mocked(searchTherapists).mockResolvedValue({ ok: false, kind: 'generic' });
    renderAt(`/app/results?slot=${encodeURIComponent(FUTURE)}`);
    expect(await screen.findByRole('alert')).toHaveTextContent(id.common.error);
    expect(screen.getByRole('button', { name: id.common.retry })).toBeInTheDocument();
  });

  it('sends a missing or invalid slot back to the search', () => {
    renderAt('/app/results?slot=bukan-tanggal');
    expect(screen.getByTestId('search-route')).toBeInTheDocument();
  });
});
