import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { formatIDR } from '@/lib/format';
import { paymentProvider } from '@/lib/payment';
import { LocationDisplay } from '@/test/LocationDisplay';
import { id } from '../../i18n/id';
import { bookAppointment, fetchTherapistOption, searchTherapists } from './api';
import { PayPage } from './PayPage';
import { ResultsPage } from './ResultsPage';

vi.mock('./api', () => ({
  bookAppointment: vi.fn(),
  fetchTherapistOption: vi.fn(),
  searchTherapists: vi.fn(),
}));
vi.mock('@/lib/payment', () => ({ paymentProvider: { pay: vi.fn() } }));

const SLOT = '2026-12-14T04:00:00.000Z';

const citra = {
  id: 't3',
  name: 'Citra Maharani',
  bio: '',
  serviceName: 'Totok Punggung',
  serviceDescription: '',
  priceIdr: 350000,
};

function renderPay() {
  return render(
    <MemoryRouter
      initialEntries={[`/app/pay?slot=${encodeURIComponent(SLOT)}&therapist=t3`]}
    >
      <Routes>
        <Route path="/app/pay" element={<PayPage />} />
        <Route path="/app/results" element={<ResultsPage />} />
        <Route path="/app/confirmation/:appointmentId" element={<LocationDisplay />} />
        <Route path="/app" element={<div data-testid="search-route" />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  window.sessionStorage.clear();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-14T03:30:00Z'));
  vi.mocked(fetchTherapistOption).mockReset().mockResolvedValue(citra);
  vi.mocked(bookAppointment).mockReset();
  vi.mocked(searchTherapists).mockReset().mockResolvedValue({ ok: true, therapists: [] });
  vi.mocked(paymentProvider.pay).mockReset().mockResolvedValue({ status: 'mock_paid' });
});

afterEach(() => vi.useRealTimers());

describe('PayPage', () => {
  it('shows the summary with the price read from the database', async () => {
    renderPay();
    expect(await screen.findByTestId('pay-total')).toHaveTextContent(formatIDR(350000));
    expect(screen.getByText('Citra Maharani')).toBeInTheDocument();
    expect(screen.getByTestId('pay-button')).toHaveTextContent(id.booking.pay.pay);
  });

  it('pays, books once, and opens the confirmation; the button is locked meanwhile', async () => {
    let finishPayment: () => void = () => {};
    vi.mocked(paymentProvider.pay).mockImplementation(
      () => new Promise((resolve) => (finishPayment = () => resolve({ status: 'mock_paid' }))),
    );
    vi.mocked(bookAppointment).mockResolvedValue({ ok: true, appointmentId: 'a1' });
    const user = userEvent.setup();
    renderPay();
    await user.click(await screen.findByTestId('pay-button'));
    expect(screen.getByTestId('pay-button')).toBeDisabled();
    expect(screen.getByTestId('pay-button')).toHaveTextContent(id.booking.pay.paying);
    expect(bookAppointment).not.toHaveBeenCalled();
    await act(async () => finishPayment());
    expect(await screen.findByTestId('location')).toHaveTextContent('/app/confirmation/a1');
    expect(paymentProvider.pay).toHaveBeenCalledWith(350000, {
      therapistId: 't3',
      slotStart: new Date(SLOT),
    });
    expect(bookAppointment).toHaveBeenCalledTimes(1);
    expect(bookAppointment).toHaveBeenCalledWith('t3', new Date(SLOT));
  });

  it('shows the slot-taken message and returns to the results', async () => {
    vi.mocked(bookAppointment).mockResolvedValue({ ok: false, kind: 'slotTaken' });
    const user = userEvent.setup();
    renderPay();
    await user.click(await screen.findByTestId('pay-button'));
    expect(await screen.findByTestId('results-notice')).toHaveTextContent(
      id.booking.errors.slotTaken,
    );
    expect(searchTherapists).toHaveBeenCalled();
  });

  it('keeps the client on the page with a generic error when booking fails', async () => {
    vi.mocked(bookAppointment).mockResolvedValue({ ok: false, kind: 'generic' });
    const user = userEvent.setup();
    renderPay();
    await user.click(await screen.findByTestId('pay-button'));
    expect(await screen.findByRole('alert')).toHaveTextContent(id.common.error);
    expect(screen.getByTestId('pay-button')).toBeEnabled();
  });
});
