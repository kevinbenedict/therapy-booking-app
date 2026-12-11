import { useCallback, useEffect, useRef, useState } from 'react';

export type LoadState<T> =
  { status: 'loading' } | { status: 'error' } | { status: 'ready'; data: T };

/**
 * Loads once per `load` function (wrap it in useCallback). `retry` starts over after an error.
 * `reload` refreshes in the background and keeps the shown data if the refresh fails.
 */
export function useLoad<T>(load: () => Promise<T>) {
  const [state, setState] = useState<LoadState<T>>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const loadedBy = useRef<(() => Promise<T>) | null>(null);

  useEffect(() => {
    let active = true;
    load().then(
      (data) => {
        if (!active) return;
        loadedBy.current = load;
        setState({ status: 'ready', data });
      },
      () => {
        if (active && loadedBy.current !== load) setState({ status: 'error' });
      },
    );
    return () => {
      active = false;
    };
  }, [load, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  function retry() {
    loadedBy.current = null;
    setState({ status: 'loading' });
    reload();
  }

  return { state, retry, reload };
}
