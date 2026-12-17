import { expect, it } from 'vitest';
import { customerSchema } from '../customer';

it('normalises the phone and trims the name and note', () => {
  expect(customerSchema.parse({ name: '  Juma Ally ', phone: '0754 111 222', note: '  Prefers WhatsApp ' })).toEqual({
    name: 'Juma Ally',
    phone: '+255754111222',
    note: 'Prefers WhatsApp',
  });
});

it('asks for a name and a valid phone, and keeps the note short', () => {
  const messages = customerSchema.safeParse({ name: ' ', phone: '123', note: 'x'.repeat(201) }).error?.issues.map((i) => i.message);
  expect(messages).toEqual(['Enter the customer’s name', 'Enter a valid phone number', 'Note must be at most 200 characters']);
});
