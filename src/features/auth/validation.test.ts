import { describe, expect, it } from 'vitest';
import { id } from '../../i18n/id';
import { hasErrors, validateLogin, validateSignup } from './validation';

describe('validateLogin', () => {
  it('accepts a valid email and any non-empty password', () => {
    expect(hasErrors(validateLogin({ email: 'a@b.co', password: 'x' }))).toBe(false);
  });

  it('flags a bad email and an empty password', () => {
    const errors = validateLogin({ email: 'not-an-email', password: '' });
    expect(errors.email).toBe(id.auth.validation.emailInvalid);
    expect(errors.password).toBe(id.auth.validation.passwordRequired);
  });
});

describe('validateSignup', () => {
  it('accepts valid input', () => {
    expect(hasErrors(validateSignup({ name: 'Sari', email: 'sari@mail.com', password: '12345678' }))).toBe(false);
  });

  it('requires a name, a valid email and 8+ characters', () => {
    const errors = validateSignup({ name: '  ', email: 'x', password: '1234567' });
    expect(errors.name).toBe(id.auth.validation.nameRequired);
    expect(errors.email).toBe(id.auth.validation.emailInvalid);
    expect(errors.password).toBe(id.auth.validation.passwordShort);
  });
});
