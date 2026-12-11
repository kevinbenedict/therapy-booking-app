import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthContext } from '@/features/auth/auth-context';
import type { AuthState } from '@/features/auth/types';
import { id } from '../i18n/id';
import { AppRoutes } from './AppRoutes';

// The real api module talks to Supabase; the routes only need the logout button's import to resolve.
vi.mock('@/features/auth/api', () => ({
  signInWithPassword: vi.fn(),
  signUpWithPassword: vi.fn(),
  signOut: vi.fn(),
  fetchProfile: vi.fn(),
}));

// The therapist home loads appointments and subscribes to Realtime.
vi.mock('@/features/appointments/api', () => ({
  fetchAppointments: vi.fn().mockResolvedValue([]),
  fetchNextSlotStart: vi.fn(),
  subscribeToAppointments: vi.fn(() => () => {}),
}));

const signedOut: AuthState = { status: 'signedOut' };
const client: AuthState = {
  status: 'signedIn',
  userId: 'c1',
  profile: { id: 'c1', role: 'client', name: 'Sari' },
};
const therapist: AuthState = {
  status: 'signedIn',
  userId: 't1',
  profile: { id: 't1', role: 'therapist', name: 'Dewi' },
};

function renderAt(path: string, auth: AuthState) {
  return render(
    <AuthContext.Provider value={auth}>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

const loginHeading = () => screen.getByRole('heading', { level: 1, name: id.auth.loginTitle });

describe('public routes', () => {
  it('shows the health status without signing in', () => {
    renderAt('/health', signedOut);
    expect(screen.getByTestId('health-status')).toHaveTextContent(id.health.running);
  });

  it('shows a not-found page for unknown routes', () => {
    renderAt('/tidak-ada', signedOut);
    expect(screen.getByRole('heading', { name: id.notFound.title })).toBeInTheDocument();
  });
});

describe('signed-out visitors', () => {
  it.each(['/', '/app', '/therapist', '/therapist/anything'])('are sent from %s to login', (path) => {
    renderAt(path, signedOut);
    expect(loginHeading()).toBeInTheDocument();
  });

  it('can open the signup page', () => {
    renderAt('/signup', signedOut);
    expect(screen.getByRole('heading', { level: 1, name: id.auth.signupTitle })).toBeInTheDocument();
  });
});

describe('client', () => {
  it('lands on the client home from /', () => {
    renderAt('/', client);
    expect(screen.getByRole('heading', { name: id.clientHome.title })).toBeInTheDocument();
    expect(screen.getByTestId('greeting')).toHaveTextContent('Sari');
  });

  it.each(['/therapist', '/therapist/anything'])('is redirected from %s to the client home', (path) => {
    renderAt(path, client);
    expect(screen.getByRole('heading', { name: id.clientHome.title })).toBeInTheDocument();
  });

  it.each(['/login', '/signup'])('is redirected from %s to the client home', (path) => {
    renderAt(path, client);
    expect(screen.getByRole('heading', { name: id.clientHome.title })).toBeInTheDocument();
  });

  it('sees not-found for an unknown route under /app', () => {
    renderAt('/app/anything', client);
    expect(screen.getByRole('heading', { name: id.notFound.title })).toBeInTheDocument();
  });
});

describe('therapist', () => {
  it('lands on the therapist home from /', () => {
    renderAt('/', therapist);
    expect(screen.getByRole('heading', { name: id.therapistHome.title })).toBeInTheDocument();
    expect(screen.getByTestId('greeting')).toHaveTextContent('Dewi');
  });

  it.each(['/app', '/app/anything', '/login'])('is redirected from %s to the therapist home', (path) => {
    renderAt(path, therapist);
    expect(screen.getByRole('heading', { name: id.therapistHome.title })).toBeInTheDocument();
  });
});

describe('transient states', () => {
  it('shows a loading indicator while the session is being restored', () => {
    renderAt('/app', { status: 'loading' });
    expect(screen.getByRole('status')).toHaveTextContent(id.common.loading);
  });

  it('shows a profile error with a logout button when the profile cannot be loaded', () => {
    renderAt('/app', { status: 'error' });
    expect(screen.getByRole('heading', { name: id.profileError.title })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: id.auth.logout })).toBeInTheDocument();
  });
});
