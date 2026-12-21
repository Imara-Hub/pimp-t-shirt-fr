'use client';

import { useMutation } from '@apollo/client/react';
import { useState } from 'react';
import { FormDialog } from '@/components/form-dialog';
import { NameField, PhoneField, TextField } from '@/components/form/fields';
import type { CustomerFieldsFragment } from '@/gql/graphql';
import { useFormErrors } from '@/lib/forms/use-form-errors';
import { useT } from '@/lib/i18n/i18n';
import { localPhone } from '@/lib/phone';
import { customerSchema, type CustomerValues } from '@/lib/validation/customer';
import { CreateCustomerDocument, UpdateCustomerDocument } from './documents';
import { notifySaved } from '@/components/toaster';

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
  const t = useT();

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
    notifySaved(t(customer ? 'toast.saved' : 'toast.added', { name: input.name }));
    if (!customer && added) onAdded(added);
    onClose();
  }

  return (
    <FormDialog
      onClose={onClose}
      title={customer ? t('common.editName', { name: customer.name }) : t('customers.add')}
      {...(customer ? {} : { description: t('customers.dialogHint') })}
      submitLabel={customer ? t('common.saveChanges') : t('customers.add')}
      loading={creating.loading || updating.loading}
      formError={errors.formError}
      onSubmit={submit}
    >
      <NameField
        label={t('common.name')}
        placeholder={t('common.fullName')}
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
        label={t('common.noteOptional')}
        name="note"
        placeholder={t('customers.noteExample')}
        value={values.note}
        onChange={(note) => setValues((v) => ({ ...v, note }))}
        error={errors.fieldErrors.note}
      />
    </FormDialog>
  );
}
