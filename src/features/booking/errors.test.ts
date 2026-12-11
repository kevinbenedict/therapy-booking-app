import { describe, expect, it } from 'vitest';
import { id } from '../../i18n/id';
import { mapBookingError } from './errors';

describe('mapBookingError', () => {
  it.each([
    ['slot_taken', 'slotTaken'],
    ['invalid_slot', 'invalidSlot'],
    ['therapist_unavailable', 'therapistUnavailable'],
  ])('maps %s to %s', (message, kind) => {
    expect(mapBookingError({ message })).toBe(kind);
  });

  it('falls back to generic for anything else', () => {
    expect(mapBookingError({ message: 'forbidden' })).toBe('generic');
    expect(mapBookingError({ message: 'duplicate key value violates unique constraint' })).toBe(
      'generic',
    );
    expect(mapBookingError({})).toBe('generic');
  });

  it('has an Indonesian message for every kind, with the required wording', () => {
    expect(id.booking.errors.slotTaken).toBe('Slot ini baru saja dipesan. Silakan pilih waktu lain.');
    expect(id.booking.errors.invalidSlot).toBe('Waktu ini sudah lewat. Silakan pilih waktu lain.');
    expect(id.booking.errors.therapistUnavailable).not.toBe('');
    expect(id.booking.errors.generic).toBe('Terjadi kesalahan. Silakan coba lagi.');
  });
});
