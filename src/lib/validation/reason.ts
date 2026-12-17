import { z } from 'zod';

/** Why something was done: a refund, a cancelled order, a reprint or a misprint. */
export const reasonText = z
  .string()
  .trim()
  .min(3, 'Say why, in at least 3 characters')
  .max(200, 'Reason must be at most 200 characters');

export const reasonSchema = z.object({ reason: reasonText });
