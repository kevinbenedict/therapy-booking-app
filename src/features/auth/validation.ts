import { id } from '../../i18n/id';

export const MIN_PASSWORD_LENGTH = 8;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type FieldErrors = Partial<Record<'name' | 'email' | 'password', string>>;

export function hasErrors(errors: FieldErrors): boolean {
  return Object.keys(errors).length > 0;
}

export function validateLogin(input: { email: string; password: string }): FieldErrors {
  const t = id.auth.validation;
  const errors: FieldErrors = {};
  if (!EMAIL_PATTERN.test(input.email.trim())) errors.email = t.emailInvalid;
  if (input.password.length === 0) errors.password = t.passwordRequired;
  return errors;
}

export function validateSignup(input: { name: string; email: string; password: string }): FieldErrors {
  const t = id.auth.validation;
  const errors: FieldErrors = {};
  if (input.name.trim().length === 0) errors.name = t.nameRequired;
  if (!EMAIL_PATTERN.test(input.email.trim())) errors.email = t.emailInvalid;
  if (input.password.length < MIN_PASSWORD_LENGTH) errors.password = t.passwordShort;
  return errors;
}
