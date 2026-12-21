import { z } from 'zod';
import { ROLES } from '../roles';
import { phoneSchema, pinLengthSchema, pinMatchesLength } from './auth';
import { nameSchema } from './name';

/** Name, phone and role, as edited by the Owner. */
export const staffDetailsSchema = z.object({ name: nameSchema('Enter a name'), phone: phoneSchema, role: z.enum(ROLES) });

/** A join link: the Owner names the person and their role; they type their own phone and PIN. */
export const inviteStaffSchema = staffDetailsSchema.pick({ name: true, role: true });

/** Using a link: the phone only when joining, and the PIN twice. Owners and Managers get 6 digits only. */
export const acceptInviteSchema = z
  .object({ phone: phoneSchema.optional(), pin: z.string(), confirmPin: z.string(), pinLength: pinLengthSchema })
  .superRefine(pinMatchesLength)
  .refine((values) => values.pin === values.confirmPin, { path: ['confirmPin'], message: 'PINs do not match' });

export type AcceptInviteValues = z.input<typeof acceptInviteSchema>;
