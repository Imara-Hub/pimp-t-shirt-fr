import { z } from 'zod';
import type { Size, StockAdjustReason } from '@/gql/graphql';
import { formatAmount } from '../money';
import { colourKey, SIZES } from './catalogue';
import { wholeNumber } from './number';

/** Same limit as the backend: guards against typos like 10000 for 100. */
export const MAX_STOCK_QUANTITY = 10_000;

const TOO_MANY = `At most ${formatAmount(MAX_STOCK_QUANTITY)} at a time`;

export const ADJUST_REASONS = ['ADJUST', 'SPOILAGE'] as const satisfies readonly StockAdjustReason[];

const noteSchema = z.string().trim().max(200, 'Note must be at most 200 characters');

export function emptyQuantities(): Record<Size, string> {
  return { S: '', M: '', L: '', XL: '', XXL: '', XXXL: '' };
}

/** One colour row of a delivery: the colour and a count per size (blank means none arrived). */
export interface DeliveryRow {
  colour: string;
  hex: string;
  other?: boolean;
  quantities: Record<Size, string>;
}

/** What the receiveDelivery mutation takes for one colour. `hex` only for a colour new to the product. */
export interface DeliveryColour {
  colour: string;
  hex: string | null;
  quantities: { size: Size; quantity: number }[];
}

export type DeliveryCheck =
  | { ok: true; colours: DeliveryColour[]; note: string | null; shirts: number }
  | { ok: false; rows: Record<number, { colour?: string; quantities?: string }>; form?: string; note?: string };

const COLOUR_MAX = 30;

/**
 * A delivery of one product in several colours: the rows with a count go out, the rest (e.g. the
 * product's colours left blank) are skipped. A row with counts needs its colour; each colour once;
 * at most 10,000 per size; at least one size in the whole delivery. `known`: the product's colour keys.
 */
export function checkDelivery(rows: readonly DeliveryRow[], note: string, known: ReadonlySet<string>): DeliveryCheck {
  const problems: Record<number, { colour?: string; quantities?: string }> = {};
  const colours: DeliveryColour[] = [];
  const seen = new Map<string, number>();
  rows.forEach((row, index) => {
    const quantities = SIZES.flatMap((size) =>
      Number(row.quantities[size] || 0) > 0 ? [{ size, quantity: Number(row.quantities[size]) }] : [],
    );
    if (quantities.length === 0) return;
    const colour = row.colour.trim().replace(/\s+/g, ' ');
    const key = colourKey(colour);
    if (key === '') return void (problems[index] = { colour: 'Enter the colour' });
    if (colour.length > COLOUR_MAX) return void (problems[index] = { colour: 'Colour must be at most 30 characters' });
    if (seen.has(key)) return void (problems[index] = { colour: 'List each colour only once' });
    seen.set(key, index);
    if (quantities.some((line) => line.quantity > MAX_STOCK_QUANTITY)) {
      return void (problems[index] = { quantities: TOO_MANY });
    }
    colours.push({ colour, hex: known.has(key) ? null : row.hex, quantities });
  });
  const trimmed = note.trim();
  const noteProblem = trimmed.length > 200 ? 'Note must be at most 200 characters' : undefined;
  if (Object.keys(problems).length > 0 || noteProblem) {
    return { ok: false, rows: problems, ...(noteProblem ? { note: noteProblem } : {}) };
  }
  if (colours.length === 0) return { ok: false, rows: {}, form: 'Enter how many arrived for at least one size' };
  const shirts = colours.reduce((sum, c) => sum + c.quantities.reduce((n, line) => n + line.quantity, 0), 0);
  return { ok: true, colours, note: trimmed || null, shirts };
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
