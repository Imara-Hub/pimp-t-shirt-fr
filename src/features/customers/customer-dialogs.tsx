'use client';

import { useMutation } from '@apollo/client/react';
import { useState } from 'react';
import { FormDialog } from '@/components/form-dialog';
import { NameField, PhoneField, TextField } from '@/components/form/fields';
import type { CustomerFieldsFragment } from '@/gql/graphql';
import { useFormErrors } from '@/lib/forms/use-form-errors';
import { localPhone } from '@/lib/phone';
import { customerSchema, type CustomerValues } from '@/lib/validation/customer';
import { CreateCustomerDocument, UpdateCustomerDocument } from './documents';

export type Customer = CustomerFieldsFragment;

const FIELDS = ['name', 'phone', 'note'] as const;

interface CustomerDialogProps {
  /** Missing when adding a new customer. */
  customer?: Customer;
  /** Called with a newly added customer (not after an edit). */
  onAdded: (customer: Customer) => void;
  onClose: () => void;
}

/** Add a customer, or edit one: the same three boxes either way. */
export function CustomerDialog({ customer, onAdded, onClose }: CustomerDialogProps) {
  const [values, setValues] = useState<CustomerValues>({
    name: customer?.name ?? '',
    phone: customer ? localPhone(customer.phone) : '',
    note: customer?.note ?? '',
  });
  const errors = useFormErrors(FIELDS);
  const [create, creating] = useMutation(CreateCustomerDocument);
  const [update, updating] = useMutation(UpdateCustomerDocument);

  async function submit() {
    const parsed = customerSchema.safeParse(values);
    if (!parsed.success) return errors.showInvalid(parsed.error);
    const input = parsed.data;
    let added: Customer | undefined;
    const saved = await errors.attempt(async () => {
      if (customer) await update({ variables: { id: customer.id, input } });
      else added = (await create({ variables: { input } })).data?.createCustomer;
    });
    if (!saved) return;
    if (!customer && added) onAdded(added);
    onClose();
  }

  return (
    <FormDialog
      onClose={onClose}
      title={customer ? `Edit ${customer.name}` : 'Add customer'}
      {...(customer ? {} : { description: 'The phone number is how the shop reaches them when an order is ready.' })}
      submitLabel={customer ? 'Save changes' : 'Add customer'}
      loading={creating.loading || updating.loading}
      formError={errors.formError}
      onSubmit={submit}
    >
      <NameField
        label="Name"
        placeholder="Full name"
        value={values.name}
        onChange={(name) => setValues((v) => ({ ...v, name }))}
        error={errors.fieldErrors.name}
      />
      <PhoneField
        autoComplete="off"
        value={values.phone}
        onChange={(phone) => setValues((v) => ({ ...v, phone }))}
        error={errors.fieldErrors.phone}
      />
      <TextField
        label="Note (optional)"
        name="note"
        placeholder="e.g. Prefers WhatsApp"
        value={values.note}
        onChange={(note) => setValues((v) => ({ ...v, note }))}
        error={errors.fieldErrors.note}
      />
    </FormDialog>
  );
}
