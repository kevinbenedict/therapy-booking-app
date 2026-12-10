export type AuthErrorKind =
  | 'invalidCredentials'
  | 'emailTaken'
  | 'weakPassword'
  | 'rateLimited'
  | 'confirmationRequired'
  | 'generic';

type ErrorLike = { code?: string | undefined; message?: string | undefined };

// Maps a Supabase Auth error to one of our kinds. UI text for each kind is in i18n/id.ts.
export function mapAuthError(error: ErrorLike): AuthErrorKind {
  switch (error.code) {
    case 'invalid_credentials':
      return 'invalidCredentials';
    case 'user_already_exists':
    case 'email_exists':
      return 'emailTaken';
    case 'weak_password':
      return 'weakPassword';
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      return 'rateLimited';
  }
  // Older responses carry only a message.
  if (error.message?.toLowerCase().includes('invalid login credentials')) return 'invalidCredentials';
  return 'generic';
}
