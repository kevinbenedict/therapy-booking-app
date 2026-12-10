import type { AppRole } from './types';

export function roleHome(role: AppRole): string {
  return role === 'therapist' ? '/therapist' : '/app';
}
