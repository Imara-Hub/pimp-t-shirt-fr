'use client';

import { useMutation } from '@apollo/client/react';
import { SimpleGrid } from '@chakra-ui/react';
import { useState } from 'react';
import { FormDialog } from '@/components/form-dialog';
import { MoneyField } from '@/components/form/fields';
import { useFormErrors } from '@/lib/forms/use-form-errors';
import { feesSchema } from '@/lib/validation/catalogue';
import { PricingDocument, UpdateFeesDocument } from './documents';

const FEE_FIELDS = ['designFee', 'rushFee'] as const;

export function FeesDialog({ designFee, rushFee, onClose }: { designFee: number; rushFee: number; onClose: () => void }) {
  const [values, setValues] = useState({ designFee: String(designFee), rushFee: String(rushFee) });
  const errors = useFormErrors(FEE_FIELDS);
  const [updateFees, { loading }] = useMutation(UpdateFeesDocument, { refetchQueries: [PricingDocument] });

  async function submit() {
    const parsed = feesSchema.safeParse(values);
    if (!parsed.success) return errors.showInvalid(parsed.error);
    if (await errors.attempt(() => updateFees({ variables: { input: parsed.data } }))) onClose();
  }

  return (
    <FormDialog
      onClose={onClose}
      title="Fees"
      description="Fixed amounts added once per print order."
      submitLabel="Save fees"
      loading={loading}
      formError={errors.formError}
      onSubmit={submit}
    >
      <SimpleGrid columns={{ base: 1, sm: 2 }} gap="5">
        <MoneyField
          label="Design fee"
          helper="Every print order"
          value={values.designFee}
          onChange={(designFee) => setValues((v) => ({ ...v, designFee }))}
          error={errors.fieldErrors.designFee}
        />
        <MoneyField
          label="Rush fee"
          helper="Rush orders only"
          value={values.rushFee}
          onChange={(rushFee) => setValues((v) => ({ ...v, rushFee }))}
          error={errors.fieldErrors.rushFee}
        />
      </SimpleGrid>
    </FormDialog>
  );
}
