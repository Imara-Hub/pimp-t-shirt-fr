import { z } from 'zod';
import { phoneSchema } from './auth';
import { nameSchema } from './name';

/** A customer as typed into the Add or Edit dialog. A blank note is sent as "" so an edit clears it. */
export const customerSchema = z.object({
  name: nameSchema('Enter the customer’s name'),
  phone: phoneSchema,
  note: z.string().trim().max(200, 'Note must be at most 200 characters'),
});

export type CustomerValues = z.input<typeof customerSchema>;
