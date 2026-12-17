import { z } from 'zod';

export const refundSchema = z.object({
  reason: z.string().trim().min(3, 'Say why, in at least 3 characters').max(200, 'Reason must be at most 200 characters'),
});
