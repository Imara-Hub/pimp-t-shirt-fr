import { z } from 'zod';
import { ROLES } from '../roles';
import { phoneSchema, pinLengthSchema, pinMatchesLength } from './auth';
import { nameSchema } from './name';

/** Name, phone and role, as edited by the Owner. */
export const staffDetailsSchema = z.object({ name: nameSchema('Enter a name'), phone: phoneSchema, role: z.enum(ROLES) });

export type StaffDetailsValues = z.input<typeof staffDetailsSchema>;

export const newStaffSchema = staffDetailsSchema
  .extend({ pin: z.string(), pinLength: pinLengthSchema })
  .superRefine(pinMatchesLength);

export type NewStaffValues = z.input<typeof newStaffSchema>;

export const newPinSchema = z.object({ pin: z.string(), pinLength: pinLengthSchema }).superRefine(pinMatchesLength);
