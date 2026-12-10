import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthContext } from '@/features/auth/auth-context';
import { id } from '../../i18n/id';
import { fetchAvailability, fetchTherapist, saveAvailability } from './api';
import { AvailabilityPage } from './AvailabilityPage';

vi.mock('./api', () => ({
  fetchTherapist: vi.fn(),
  updateTherapist: vi.fn(),
  fetchAvailability: vi.fn(),
  saveAvailability: vi.fn(),
}));

const details = { bio: '', serviceName: 'Konseling', serviceDescription: '', priceIdr: 1 };

function renderPage() {
  return render(
    <AuthContext.Provider
      value={{
        status: 'signedIn',
        userId: 't1',
        profile: { id: 't1', role: 'therapist', name: 'Anindya' },
      }}
    >
      <MemoryRouter>
        <AvailabilityPage />
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

beforeEach(() => {
  vi.mocked(fetchTherapist).mockReset().mockResolvedValue(details);
  vi.mocked(fetchAvailability).mockReset().mockResolvedValue(new Set(['1-10']));
  vi.mocked(saveAvailability).mockReset().mockResolvedValue(true);
});

describe('AvailabilityPage', () => {
  it('shows 70 cells with the saved ones pressed', async () => {
    renderPage();
    expect(await screen.findByTestId('slot-1-10')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('slot-7-17')).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getAllByTestId(/^slot-/)).toHaveLength(70);
    expect(screen.getByTestId('availability-save')).toBeDisabled();
  });

  it('toggles cells and saves only the changes', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(await screen.findByTestId('slot-1-10'));
    await user.click(screen.getByTestId('slot-2-9'));
    await user.click(screen.getByTestId('availability-save'));
    expect(saveAvailability).toHaveBeenCalledWith('t1', ['2-9'], ['1-10']);
    expect(await screen.findByRole('status')).toHaveTextContent(id.common.saved);
    expect(screen.getByTestId('availability-save')).toBeDisabled();
  });

  it('keeps the changes when saving fails so they can be retried', async () => {
    vi.mocked(saveAvailability).mockResolvedValue(false);
    const user = userEvent.setup();
    renderPage();
    await user.click(await screen.findByTestId('slot-2-9'));
    await user.click(screen.getByTestId('availability-save'));
    expect(await screen.findByRole('alert')).toHaveTextContent(id.common.error);
    expect(screen.getByTestId('slot-2-9')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('availability-save')).toBeEnabled();
  });

  it('shows a generic error with retry when loading fails', async () => {
    vi.mocked(fetchAvailability).mockRejectedValueOnce(new Error('raw database text'));
    const user = userEvent.setup();
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent(id.common.error);
    expect(screen.queryByText('raw database text')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: id.common.retry }));
    expect(await screen.findByTestId('slot-1-10')).toBeInTheDocument();
  });
});
