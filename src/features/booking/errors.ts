export type BookingErrorKind = 'slotTaken' | 'invalidSlot' | 'therapistUnavailable' | 'generic';

type ErrorLike = { message?: string | undefined };

// Maps the message raised by search_available_therapists / book_appointment to one of our kinds.
// UI text for each kind is in i18n/id.ts. Raw database text is never shown.
export function mapBookingError(error: ErrorLike): BookingErrorKind {
  const message = error.message ?? '';
  if (message.includes('slot_taken')) return 'slotTaken';
  if (message.includes('invalid_slot')) return 'invalidSlot';
  if (message.includes('therapist_unavailable')) return 'therapistUnavailable';
  return 'generic';
}
