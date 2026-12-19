import { z } from 'zod';
import type { Role } from '@/gql/graphql';
import { ROLES } from '../roles';
import { phoneSchema, pinLengthSchema, pinMatchesLength } from './auth';
import { nameSchema } from './name';

export const OWNER_NEEDS_PHONE = 'An Owner needs a phone number: their recovery code goes with it.';

/** An optional phone box: empty means none, otherwise a valid number in +255 form. */
const optionalPhoneSchema = z.string().transform((phone, ctx) => {
  if (!phone.trim()) return null;
  const parsed = phoneSchema.safeParse(phone);
  if (parsed.success) return parsed.data;
  for (const issue of parsed.error.issues) ctx.addIssue({ code: 'custom', message: issue.message });
  return z.NEVER;
});

const staffDetails = { name: nameSchema('Enter a name'), phone: optionalPhoneSchema, role: z.enum(ROLES) };

const ownerHasPhone = (values: { role: Role; phone: string | null }) => values.role !== 'OWNER' || values.phone !== null;

/** Checked even when another box is wrong, so every mistake shows at once. */
const ownerNeedsPhone = {
  path: ['phone'],
  message: OWNER_NEEDS_PHONE,
  when: ({ issues }: z.core.ParsePayload) => !issues.some((issue) => issue.path?.[0] === 'phone' || issue.path?.[0] === 'role'),
};

/**
 * Name, role and an optional phone, as the Owner types them. Staff log in by tapping their name, so only Owners need
 * a phone (their recovery code goes with it).
 */
export const staffDetailsSchema = z.object(staffDetails).refine(ownerHasPhone, ownerNeedsPhone);

export type StaffDetailsValues = z.input<typeof staffDetailsSchema>;

/** A new team member: their details and the PIN the Owner gives them. */
export const newStaffSchema = z
  .object({ ...staffDetails, pin: z.string(), pinLength: pinLengthSchema })
  .superRefine(pinMatchesLength)
  .refine(ownerHasPhone, ownerNeedsPhone);
