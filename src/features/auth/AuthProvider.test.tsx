import { act, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchProfile } from './api';
import { AuthProvider } from './AuthProvider';
import { useAuth } from './useAuth';

type Session = { user: { id: string } } | null;
type Listener = (event: string, session: Session) => void;

const mocks = vi.hoisted(() => ({
  listener: null as Listener | null,
  unsubscribe: vi.fn(),
}));

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      onAuthStateChange: (callback: Listener) => {
        mocks.listener = callback;
        return { data: { subscription: { unsubscribe: mocks.unsubscribe } } };
      },
    },
  },
}));

vi.mock('./api', () => ({ fetchProfile: vi.fn() }));

function Probe() {
  const auth = useAuth();
  return <p data-testid="state">{auth.status === 'signedIn' ? `signedIn:${auth.profile.role}` : auth.status}</p>;
}

function emit(event: string, session: Session) {
  act(() => {
    mocks.listener?.(event, session);
  });
}

const state = () => screen.getByTestId('state');
const sessionFor = (userId: string): Session => ({ user: { id: userId } });

beforeEach(() => {
  mocks.listener = null;
  mocks.unsubscribe.mockReset();
  vi.mocked(fetchProfile).mockReset();
});

describe('AuthProvider', () => {
  it('starts in the loading state', () => {
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );
    expect(state()).toHaveTextContent('loading');
  });

  it('becomes signedOut when there is no session', async () => {
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );
    emit('INITIAL_SESSION', null);
    await waitFor(() => expect(state()).toHaveTextContent('signedOut'));
  });

  it('loads the profile and exposes the role when there is a session', async () => {
    vi.mocked(fetchProfile).mockResolvedValue({ id: 'u1', role: 'therapist', name: 'Dewi' });
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );
    emit('INITIAL_SESSION', sessionFor('u1'));
    await waitFor(() => expect(state()).toHaveTextContent('signedIn:therapist'));
    expect(fetchProfile).toHaveBeenCalledWith('u1');
  });

  it('goes to the error state when the profile cannot be loaded', async () => {
    vi.mocked(fetchProfile).mockResolvedValue(null);
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );
    emit('SIGNED_IN', sessionFor('u1'));
    await waitFor(() => expect(state()).toHaveTextContent('error'));
  });

  it('does not refetch the profile for repeated events of the same user', async () => {
    vi.mocked(fetchProfile).mockResolvedValue({ id: 'u1', role: 'client', name: 'Sari' });
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );
    emit('INITIAL_SESSION', sessionFor('u1'));
    await waitFor(() => expect(state()).toHaveTextContent('signedIn:client'));
    emit('SIGNED_IN', sessionFor('u1'));
    emit('TOKEN_REFRESHED', sessionFor('u1'));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(fetchProfile).toHaveBeenCalledTimes(1);
  });

  it('returns to signedOut after sign-out', async () => {
    vi.mocked(fetchProfile).mockResolvedValue({ id: 'u1', role: 'client', name: 'Sari' });
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );
    emit('INITIAL_SESSION', sessionFor('u1'));
    await waitFor(() => expect(state()).toHaveTextContent('signedIn:client'));
    emit('SIGNED_OUT', null);
    await waitFor(() => expect(state()).toHaveTextContent('signedOut'));
  });

  it('unsubscribes from auth events on unmount', () => {
    const { unmount } = render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );
    unmount();
    expect(mocks.unsubscribe).toHaveBeenCalled();
  });
});
