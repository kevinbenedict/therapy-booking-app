import { useEffect, useState } from 'react';
import { subscribeToAppointments, type OwnerColumn } from './api';

/**
 * Reloads on Realtime events, once the subscription is ready (to catch anything missed) and on
 * window focus (fallback if the subscription drops). `onEvent` must be a stable function.
 */
export function useLiveAppointments(options: {
  column: OwnerColumn;
  userId: string;
  event: 'INSERT' | 'UPDATE';
  reload: () => void;
  onEvent?: () => void;
}): boolean {
  const { column, userId, event, reload, onEvent } = options;
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const unsubscribe = subscribeToAppointments({
      column,
      userId,
      event,
      onEvent: () => {
        onEvent?.();
        reload();
      },
      onReady: () => {
        setReady(true);
        reload();
      },
    });
    window.addEventListener('focus', reload);
    return () => {
      unsubscribe();
      window.removeEventListener('focus', reload);
    };
  }, [column, userId, event, reload, onEvent]);

  return ready;
}
