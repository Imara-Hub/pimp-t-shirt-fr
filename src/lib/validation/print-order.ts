import { z } from 'zod';
import type { PrintPosition, PrintSize } from '@/gql/graphql';
import { SIZES } from './catalogue';

export const PRINT_POSITIONS = ['FRONT', 'BACK', 'SLEEVE'] as const satisfies readonly PrintPosition[];

export const POSITION_LABELS: Record<PrintPosition, string> = { FRONT: 'Front', BACK: 'Back', SLEEVE: 'Sleeve' };

export const PRINT_SIZES = ['A6', 'A5', 'A4', 'A3'] as const satisfies readonly PrintSize[];

/** DTF printing is sold by the sheet: whole sheets of film, a fixed price each (the server prices them too). */
export const DTF_SHEET_PRICE = 15_000;
export const DTF_SHEET_SIZE = '57 × 100 cm';
export const MAX_DTF_SHEETS = 100;

/** Below this share up front, only the Owner or a Manager may take the order (the server checks too). */
export const DEFAULT_DEPOSIT_PERCENT = 50;

/** The form as typed. Quantities and the deposit share hold digits; a position with '' is not printed. */
export interface PrintOrderValues {
  customerId: string;
  productId: string;
  colour: string;
  quantities: Partial<Record<(typeof SIZES)[number], string>>;
  placements: Record<PrintPosition, PrintSize | ''>;
  /** Whole DTF sheets the designs fill, as typed. */
  sheets: string;
  designUrl: string;
  notes: string;
  /** yyyy-mm-dd from the date picker. */
  dueDate: string;
  rush: boolean;
  depositPercent: string;
}

/** The end of the chosen day in the shop (Tanzania, UTC+3), so an order due today stays due until closing. */
export function dueDateTime(date: string): string {
  return new Date(`${date}T23:59:00+03:00`).toISOString();
}

/** What decides the price, once enough is filled in to ask the server for it; null before that. */
export function priceSpec(values: PrintOrderValues) {
  const sizes = SIZES.flatMap((size) => {
    const quantity = Number(values.quantities[size] || 0);
    return quantity > 0 ? [{ size, quantity }] : [];
  });
  const placements = PRINT_POSITIONS.flatMap((position) => {
    const printSize = values.placements[position];
    return printSize ? [{ position, printSize }] : [];
  });
  const sheets = Number(values.sheets || 0);
  if (!values.productId || sizes.length === 0 || placements.length === 0 || sheets < 1 || sheets > MAX_DTF_SHEETS) return null;
  return {
    productId: values.productId,
    sizes,
    placements,
    sheets,
    rush: values.rush,
    depositPercent: Math.min(Number(values.depositPercent || 0), 100),
  };
}

/** Checks the form before sending; sizes and positions are checked through priceSpec. */
export const printOrderSchema = z
  .object({
    customerId: z.string().min(1, 'Pick or add the customer'),
    productId: z.string().min(1, 'Pick a shirt'),
    colour: z.string().min(1, 'Pick a colour'),
    quantities: z.record(z.string(), z.string()),
    placements: z.record(z.string(), z.string()),
    sheets: z
      .string()
      .min(1, 'Enter how many sheets')
      .refine((value) => Number(value) >= 1, 'At least 1 sheet')
      .refine((value) => Number(value) <= MAX_DTF_SHEETS, `At most ${MAX_DTF_SHEETS} sheets`),
    designUrl: z.union([z.literal(''), z.url({ protocol: /^https?$/, message: 'Paste a web link (http or https)' })]),
    notes: z.string().trim().max(200, 'Notes must be at most 200 characters'),
    dueDate: z.string().min(1, 'Pick the day it is due'),
    rush: z.boolean(),
    depositPercent: z
      .string()
      .min(1, 'Enter the deposit share')
      .refine((value) => Number(value) <= 100, 'At most 100%'),
  })
  .superRefine((values, context) => {
    if (!Object.values(values.quantities).some((quantity) => Number(quantity) > 0)) {
      context.addIssue({ code: 'custom', path: ['sizes'], message: 'Enter how many of at least one size' });
    }
    if (!Object.values(values.placements).some(Boolean)) {
      context.addIssue({ code: 'custom', path: ['placements'], message: 'Pick where the design goes' });
    }
  });
