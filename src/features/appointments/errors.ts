export type CompletionErrorKind = 'alreadyCompleted' | 'emptyNotes' | 'generic';

// Maps the message raised by complete_appointment. UI text is in i18n/id.ts.
export function mapCompletionError(error: { message?: string | undefined }): CompletionErrorKind {
  const message = error.message ?? '';
  if (message.includes('already_completed')) return 'alreadyCompleted';
  if (message.includes('empty_notes')) return 'emptyNotes';
  return 'generic';
}
