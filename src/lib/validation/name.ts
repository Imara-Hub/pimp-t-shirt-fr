import { z } from 'zod';

/** A name as the backend accepts it: 1 to 80 characters once trimmed. */
export function nameSchema(missing: string) {
  return z.string().trim().min(1, missing).max(80, 'Name must be at most 80 characters');
}
