import { z } from 'zod';

/** Digits typed in a money or count box (thousands separators already removed) → a whole number. */
export function wholeNumber(missing: string) {
  return z
    .string()
    .min(1, missing)
    .transform(Number)
    .refine((value) => Number.isSafeInteger(value), 'That number is too large');
}
