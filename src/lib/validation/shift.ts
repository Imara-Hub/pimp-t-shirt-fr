import { z } from 'zod';
import { wholeNumber } from './number';

export const openShiftSchema = z.object({ openingFloat: wholeNumber('Enter the cash in the drawer (0 if none)') });

export const closeShiftSchema = z.object({
  countedCash: wholeNumber('Count the cash in the drawer and enter it'),
  note: z.string().trim().max(200, 'Note must be at most 200 characters'),
});

export type CloseShiftValues = z.input<typeof closeShiftSchema>;
