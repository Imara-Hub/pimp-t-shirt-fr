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

/** Adds an issue on `field` unless `pin` is exactly `length` digits. */
function requirePin(ctx: z.RefinementCtx, field: string, pin: string, length: PinLength): void {
  if (!/^\d+$/.test(pin) || pin.length !== length) {
    ctx.addIssue({ code: 'custom', path: [field], message: `Enter all ${length} digits of the PIN` });
  }
}

/** The PIN must have exactly the number of digits the user picked. */
export function pinMatchesLength(values: { pin: string; pinLength: PinLength }, ctx: z.RefinementCtx) {
  requirePin(ctx, 'pin', values.pin, values.pinLength);
}

/** A PIN with as many digits as picked: to log in, unlock, or give someone a new one. */
export const pinEntrySchema = z.object({ pin: z.string(), pinLength: pinLengthSchema }).superRefine(pinMatchesLength);

export const signupSchema = z
  .object({ name: nameSchema('Enter your name'), phone: phoneSchema, pin: z.string(), confirmPin: z.string(), pinLength: pinLengthSchema })
  .superRefine(pinMatchesLength)
  .refine((values) => values.pin === values.confirmPin, { path: ['confirmPin'], message: 'PINs do not match' });

export type SignupValues = z.input<typeof signupSchema>;

/** Choosing a new PIN: the current one (4 or 6 digits, as it is now), the new one (as many digits as picked) twice. */
export const changePinSchema = z
  .object({
    currentPin: z.string(),
    currentLength: pinLengthSchema,
    newPin: z.string(),
    newLength: pinLengthSchema,
    confirmPin: z.string(),
  })
  .superRefine((values, ctx) => {
    requirePin(ctx, 'currentPin', values.currentPin, values.currentLength);
    requirePin(ctx, 'newPin', values.newPin, values.newLength);
  })
  .refine((values) => values.newPin === values.confirmPin, { path: ['confirmPin'], message: 'PINs do not match' });

export type ChangePinValues = z.input<typeof changePinSchema>;

/** An Owner's PIN, to prove it is them. */
export const sixDigitPinSchema = z.object({ pin: z.string() }).superRefine((values, ctx) => requirePin(ctx, 'pin', values.pin, 6));

/** "Forgot PIN?": the Owner's phone, their recovery code, and a new 6-digit PIN twice. */
export const recoverSchema = z
  .object({
    phone: phoneSchema,
    recoveryCode: z.string().trim().min(1, 'Enter your recovery code'),
    newPin: z.string(),
    confirmPin: z.string(),
  })
  .superRefine((values, ctx) => requirePin(ctx, 'newPin', values.newPin, 6))
  .refine((values) => values.newPin === values.confirmPin, { path: ['confirmPin'], message: 'PINs do not match' });

export type RecoverValues = z.input<typeof recoverSchema>;
