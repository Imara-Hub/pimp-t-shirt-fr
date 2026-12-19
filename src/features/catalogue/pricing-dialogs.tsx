'use client';

import { useMutation } from '@apollo/client/react';
import { SimpleGrid } from '@chakra-ui/react';
import { useState } from 'react';
import { FormDialog } from '@/components/form-dialog';
import { MoneyField } from '@/components/form/fields';
import { useFormErrors } from '@/lib/forms/use-form-errors';
import { useT } from '@/lib/i18n/i18n';
import { feesSchema } from '@/lib/validation/catalogue';
import { PricingDocument, UpdateFeesDocument } from './documents';
import { notifySaved } from '@/components/toaster';

const FEE_FIELDS = ['designFee', 'rushFee'] as const;

export function FeesDialog({ designFee, rushFee, onClose }: { designFee: number; rushFee: number; onClose: () => void }) {
  const [values, setValues] = useState({ designFee: String(designFee), rushFee: String(rushFee) });
  const errors = useFormErrors(FEE_FIELDS);
  const [updateFees, { loading }] = useMutation(UpdateFeesDocument, { refetchQueries: [PricingDocument] });
  const t = useT();

  async function submit() {
    const parsed = feesSchema.safeParse(values);
    if (!parsed.success) return errors.showInvalid(parsed.error);
    if (await errors.attempt(() => updateFees({ variables: { input: parsed.data } }))) {
      notifySaved(t('toast.feesSaved'));
      onClose();
    }
  }

  return (
    <FormDialog
      onClose={onClose}
      title={t('pricing.fees')}
      description={t('pricing.feesHint')}
      submitLabel={t('pricing.saveFees')}
      loading={loading}
      formError={errors.formError}
      onSubmit={submit}
    >
      <SimpleGrid columns={{ base: 1, sm: 2 }} gap="5">
        <MoneyField
          label={t('print.designFee')}
          helper={t('pricing.everyOrder')}
          value={values.designFee}
          onChange={(designFee) => setValues((v) => ({ ...v, designFee }))}
          error={errors.fieldErrors.designFee}
        />
        <MoneyField
          label={t('print.rushFee')}
          helper={t('pricing.rushOnly')}
          value={values.rushFee}
          onChange={(rushFee) => setValues((v) => ({ ...v, rushFee }))}
          error={errors.fieldErrors.rushFee}
        />
      </SimpleGrid>
    </FormDialog>
  );
}
