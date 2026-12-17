import { useRef } from 'react';

/**
 * One id per request as it stands: sending the same thing again (say after a dropped connection) reuses the id, so
 * the server returns the first result instead of acting twice. Anything different gets a new id.
 */
export function useRequestId() {
  const current = useRef<{ key: string; id: string } | null>(null);
  return {
    for(request: unknown): string {
      const key = JSON.stringify(request);
      if (current.current?.key !== key) current.current = { key, id: crypto.randomUUID() };
      return current.current.id;
    },
    reset() {
      current.current = null;
    },
  };
}
