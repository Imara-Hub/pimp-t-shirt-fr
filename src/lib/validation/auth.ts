import { z } from 'zod';
import { nameSchema } from './name';

/**
 * Same rules as the backend (pimp-be/src/shared/schemas and users/service.ts): checked here only to
 * show mistakes before sending; the backend checks again and has the final say.
 */
export const phoneSchema = z
  .string()
  .trim()
  .min(1, 'Phone number is required')
  .transform((value) => value.replace(/[\s-]/g, '').replace(/^(?:\+?255)?0?/, ''))
  .refine((digits) => /^[67]\d{8}$/.test(digits), 'Enter a valid phone number')
  .transform((digits) => `+255${digits}`);

/** A PIN is 4 or 6 digits; the user picks which. */
export const PIN_LENGTHS = [4, 6] as const;
export type PinLength = (typeof PIN_LENGTHS)[number];

export const pinLengthSchema = z.union([z.literal(4), z.literal(6)]);

/** Why `pin` is not a PIN of `length` digits, or null. */
function pinProblem(pin: string, length: PinLength): string | null {
  return /^\d+$/.test(pin) && pin.length === length ? null : `Enter all ${length} digits of the PIN`;
}

/** The PIN must have exactly the number of digits the user picked. */
export function pinMatchesLength(values: { pin: string; pinLength: PinLength }, ctx: z.RefinementCtx) {
  const problem = pinProblem(values.pin, values.pinLength);
  if (problem) ctx.addIssue({ code: 'custom', path: ['pin'], message: problem });
}

export const loginSchema = z
  .object({ phone: phoneSchema, pin: z.string(), pinLength: pinLengthSchema })
  .superRefine(pinMatchesLength);

export type LoginValues = z.input<typeof loginSchema>;

export const signupSchema = z
  .object({ name: nameSchema('Enter your name'), phone: phoneSchema, pin: z.string(), confirmPin: z.string(), pinLength: pinLengthSchema })
  .superRefine(pinMatchesLength)
  .refine((values) => values.pin === values.confirmPin, { path: ['confirmPin'], message: 'PINs do not match' });

export type SignupValues = z.input<typeof signupSchema>;

/** Choosing a new 6-digit PIN: the current one (4 or 6 digits, as it is now), the new one twice. */
export const changePinSchema = z
  .object({ currentPin: z.string(), currentLength: pinLengthSchema, newPin: z.string(), confirmPin: z.string() })
  .superRefine((values, ctx) => {
    const current = pinProblem(values.currentPin, values.currentLength);
    if (current) ctx.addIssue({ code: 'custom', path: ['currentPin'], message: current });
    const next = pinProblem(values.newPin, 6);
    if (next) ctx.addIssue({ code: 'custom', path: ['newPin'], message: next });
  })
  .refine((values) => values.newPin === values.confirmPin, { path: ['confirmPin'], message: 'PINs do not match' });

export type ChangePinValues = z.input<typeof changePinSchema>;
