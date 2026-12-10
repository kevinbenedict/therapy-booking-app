import { describe, expect, it } from 'vitest';
import { mapAuthError } from './errors';

describe('mapAuthError', () => {
  it.each([
    ['invalid_credentials', 'invalidCredentials'],
    ['user_already_exists', 'emailTaken'],
    ['email_exists', 'emailTaken'],
    ['weak_password', 'weakPassword'],
    ['over_request_rate_limit', 'rateLimited'],
    ['over_email_send_rate_limit', 'rateLimited'],
  ])('maps code %s to %s', (code, kind) => {
    expect(mapAuthError({ code })).toBe(kind);
  });

  it('recognises the legacy invalid-credentials message', () => {
    expect(mapAuthError({ message: 'Invalid login credentials' })).toBe('invalidCredentials');
  });

  it('falls back to generic for anything else', () => {
    expect(mapAuthError({ code: 'something_new' })).toBe('generic');
    expect(mapAuthError({})).toBe('generic');
  });
});
