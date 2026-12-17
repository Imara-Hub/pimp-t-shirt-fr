import { useEffect, useState } from 'react';

/** `value`, but only once it has stopped changing for `delay` ms: a search box sends one request, not one per key. */
export function useDebouncedValue<T>(value: T, delay = 300): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return settled;
}
