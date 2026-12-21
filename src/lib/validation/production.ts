import { z } from 'zod';
import type { Size } from '@/gql/graphql';
import { wholeNumber } from './number';
import { reasonText } from './reason';

/** A misprint on a job: which size, how many of the job's shirts of that size (`max`), and what went wrong. */
export function misprintSchema(sizes: readonly { size: Size; quantity: number }[]) {
  return z
    .object({
      size: z.string(),
      quantity: wholeNumber('Enter how many').refine((value) => value >= 1, 'Enter at least 1'),
      reason: reasonText,
    })
    .transform((values, ctx) => {
      const line = sizes.find((candidate) => candidate.size === values.size);
      if (!line) {
        ctx.addIssue({ code: 'custom', path: ['size'], message: 'Pick the size' });
        return z.NEVER;
      }
      if (values.quantity > line.quantity) {
        ctx.addIssue({ code: 'custom', path: ['quantity'], message: `The order has only ${line.quantity} ${line.size}` });
        return z.NEVER;
      }
      return { size: line.size, quantity: values.quantity, reason: values.reason };
    });
}
