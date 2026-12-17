import { z } from 'zod';
import type { Size, StockAdjustReason } from '@/gql/graphql';
import { formatAmount } from '../money';
import { SIZES } from './catalogue';
import { wholeNumber } from './number';

/** Same limit as the backend: guards against typos like 10000 for 100. */
export const MAX_STOCK_QUANTITY = 10_000;

const TOO_MANY = `At most ${formatAmount(MAX_STOCK_QUANTITY)} at a time`;

export const ADJUST_REASONS = ['ADJUST', 'SPOILAGE'] as const satisfies readonly StockAdjustReason[];

const noteSchema = z.string().trim().max(200, 'Note must be at most 200 characters');

/** A delivery: one colour, a count per size (blank means none). Sends only the sizes that arrived. */
export const receiveSchema = z.object({
  productId: z.string().min(1, 'Pick a product'),
  colour: z.string().trim().min(1, 'Enter the colour').max(30, 'Colour must be at most 30 characters'),
  quantities: z
    .record(z.enum(SIZES), z.string())
    .transform((counts) =>
      SIZES.flatMap((size) => (Number(counts[size] || 0) > 0 ? [{ size, quantity: Number(counts[size]) }] : [])),
    )
    .refine((lines) => lines.length > 0, 'Enter how many arrived for at least one size')
    .refine((lines) => lines.every((line) => line.quantity <= MAX_STOCK_QUANTITY), TOO_MANY),
  note: noteSchema.transform((note) => note || null),
});

export type ReceiveValues = z.input<typeof receiveSchema>;

export function emptyQuantities(): Record<Size, string> {
  return { S: '', M: '', L: '', XL: '', XXL: '', XXXL: '' };
}

/**
 * A correction. For ADJUST the person types what they counted, and the change is worked out from
 * what the shop thinks it has (`onHand`); for SPOILAGE they type how many were spoiled.
 */
export function adjustSchema(onHand: number) {
  return z
    .object({
      reason: z.enum(ADJUST_REASONS),
      count: wholeNumber('Enter a number'),
      note: noteSchema.min(3, 'Say why, in at least 3 characters'),
    })
    .transform(({ reason, count, note }, ctx) => {
      const quantity = reason === 'SPOILAGE' ? count : count - onHand;
      const problem =
        quantity === 0
          ? reason === 'SPOILAGE'
            ? 'Enter how many were spoiled'
            : `That is already the count (${formatAmount(onHand)})`
          : Math.abs(quantity) > MAX_STOCK_QUANTITY
            ? TOO_MANY
            : null;
      if (problem) {
        ctx.addIssue({ code: 'custom', path: ['count'], message: problem });
        return z.NEVER;
      }
      return { reason, quantity, note };
    });
}

export type AdjustValues = z.input<ReturnType<typeof adjustSchema>>;
