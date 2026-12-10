import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { id } from '../../i18n/id';
import { signInWithPassword, signUpWithPassword } from './api';
import { LoginPage } from './LoginPage';
import { SignupPage } from './SignupPage';

vi.mock('./api', () => ({
  signInWithPassword: vi.fn(),
  signUpWithPassword: vi.fn(),
  signOut: vi.fn(),
  fetchProfile: vi.fn(),
}));

const t = id.auth;

beforeEach(() => {
  vi.mocked(signInWithPassword).mockReset();
  vi.mocked(signUpWithPassword).mockReset();
});

function renderPage(page: 'login' | 'signup') {
  return render(<MemoryRouter>{page === 'login' ? <LoginPage /> : <SignupPage />}</MemoryRouter>);
}

describe('LoginPage', () => {
  it('shows validation errors and does not call the API for empty input', async () => {
    const user = userEvent.setup();
    renderPage('login');
    await user.click(screen.getByRole('button', { name: t.login }));
    expect(screen.getByText(t.validation.emailInvalid)).toBeInTheDocument();
    expect(screen.getByText(t.validation.passwordRequired)).toBeInTheDocument();
    expect(signInWithPassword).not.toHaveBeenCalled();
  });

  it('submits the trimmed email and the password', async () => {
    vi.mocked(signInWithPassword).mockResolvedValue(null);
    const user = userEvent.setup();
    renderPage('login');
    await user.type(screen.getByLabelText(t.email), '  sari@mail.com ');
    await user.type(screen.getByLabelText(t.password), 'secret123');
    await user.click(screen.getByRole('button', { name: t.login }));
    expect(signInWithPassword).toHaveBeenCalledWith('sari@mail.com', 'secret123');
  });

  it('shows the Indonesian message for wrong credentials and re-enables the button', async () => {
    vi.mocked(signInWithPassword).mockResolvedValue('invalidCredentials');
    const user = userEvent.setup();
    renderPage('login');
    await user.type(screen.getByLabelText(t.email), 'sari@mail.com');
    await user.type(screen.getByLabelText(t.password), 'wrong-password');
    await user.click(screen.getByRole('button', { name: t.login }));
    expect(await screen.findByRole('alert')).toHaveTextContent(t.errors.invalidCredentials);
    expect(screen.getByRole('button', { name: t.login })).toBeEnabled();
  });
});

describe('SignupPage', () => {
  it('rejects a short password and does not call the API', async () => {
    const user = userEvent.setup();
    renderPage('signup');
    await user.type(screen.getByLabelText(t.name), 'Sari');
    await user.type(screen.getByLabelText(t.email), 'sari@mail.com');
    await user.type(screen.getByLabelText(t.password), '1234567');
    await user.click(screen.getByRole('button', { name: t.signup }));
    expect(screen.getByText(t.validation.passwordShort)).toBeInTheDocument();
    expect(signUpWithPassword).not.toHaveBeenCalled();
  });

  it('submits name, email and password and never sends a role', async () => {
    vi.mocked(signUpWithPassword).mockResolvedValue(null);
    const user = userEvent.setup();
    renderPage('signup');
    await user.type(screen.getByLabelText(t.name), 'Sari');
    await user.type(screen.getByLabelText(t.email), 'sari@mail.com');
    await user.type(screen.getByLabelText(t.password), '12345678');
    await user.click(screen.getByRole('button', { name: t.signup }));
    expect(signUpWithPassword).toHaveBeenCalledWith({
      name: 'Sari',
      email: 'sari@mail.com',
      password: '12345678',
    });
  });

  it('shows the email-taken message', async () => {
    vi.mocked(signUpWithPassword).mockResolvedValue('emailTaken');
    const user = userEvent.setup();
    renderPage('signup');
    await user.type(screen.getByLabelText(t.name), 'Sari');
    await user.type(screen.getByLabelText(t.email), 'sari@mail.com');
    await user.type(screen.getByLabelText(t.password), '12345678');
    await user.click(screen.getByRole('button', { name: t.signup }));
    expect(await screen.findByRole('alert')).toHaveTextContent(t.errors.emailTaken);
  });
});
