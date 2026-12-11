import { describe, expect, it } from 'vitest';
import { id } from '../../i18n/id';
import { mapCompletionError } from './errors';

describe('mapCompletionError', () => {
  it.each([
    ['already_completed', 'alreadyCompleted'],
    ['empty_notes', 'emptyNotes'],
    ['something else', 'generic'],
  ] as const)('maps %s to an Indonesian message', (message, kind) => {
    expect(mapCompletionError({ message })).toBe(kind);
    expect(id.detail.errors[kind]).toBeTruthy();
  });
});
