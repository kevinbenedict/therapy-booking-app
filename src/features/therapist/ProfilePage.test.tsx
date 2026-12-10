import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthContext } from '@/features/auth/auth-context';
import { id } from '../../i18n/id';
import { fetchTherapist, updateTherapist } from './api';
import { ProfilePage } from './ProfilePage';

vi.mock('./api', () => ({
  fetchTherapist: vi.fn(),
  updateTherapist: vi.fn(),
  fetchAvailability: vi.fn(),
  saveAvailability: vi.fn(),
}));

const t = id.therapistProfile;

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
        <ProfilePage />
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

beforeEach(() => {
  vi.mocked(fetchTherapist).mockReset().mockResolvedValue({
    bio: 'Bio',
    serviceName: 'Konseling',
    serviceDescription: 'Deskripsi',
    priceIdr: 250000,
  });
  vi.mocked(updateTherapist).mockReset().mockResolvedValue(true);
});

describe('ProfilePage', () => {
  it('saves the edited values', async () => {
    const user = userEvent.setup();
    renderPage();
    const price = await screen.findByLabelText(t.price);
    await user.clear(price);
    await user.type(price, '300000');
    await user.click(screen.getByTestId('profile-save'));
    expect(updateTherapist).toHaveBeenCalledWith('t1', {
      bio: 'Bio',
      serviceName: 'Konseling',
      serviceDescription: 'Deskripsi',
      priceIdr: 300000,
    });
    expect(await screen.findByRole('status')).toHaveTextContent(id.common.saved);
  });

  it('does not save a blank service name or a non-numeric price', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.clear(await screen.findByLabelText(t.serviceName));
    await user.clear(screen.getByLabelText(t.price));
    await user.type(screen.getByLabelText(t.price), '25rb');
    await user.click(screen.getByTestId('profile-save'));
    expect(screen.getByText(t.validation.serviceNameRequired)).toBeInTheDocument();
    expect(screen.getByText(t.validation.priceInvalid)).toBeInTheDocument();
    expect(updateTherapist).not.toHaveBeenCalled();
  });
});
