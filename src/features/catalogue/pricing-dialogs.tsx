'use client';

import { useMutation } from '@apollo/client/react';
import { SimpleGrid } from '@chakra-ui/react';
import { useState } from 'react';
import { FormDialog } from '@/components/form-dialog';
import { MoneyField } from '@/components/form/fields';
import type { PrintSize } from '@/gql/graphql';
import { useFormErrors } from '@/lib/forms/use-form-errors';
import { feesSchema, printPriceSchema, sidesLabel } from '@/lib/validation/catalogue';
import { PricingDocument, SetPrintPriceDocument, UpdateFeesDocument } from './documents';

/** One print size and number of sides, with its price and cost if set. */
export interface PrintSlot {
  printSize: PrintSize;
  sides: 1 | 2;
  price: number | null;
  cost: number | null;
}

const PRICE_FIELDS = ['price', 'cost'] as const;

export function PrintPriceDialog({ slot, onClose }: { slot: PrintSlot; onClose: () => void }) {
  const [values, setValues] = useState({
    price: slot.price != null ? String(slot.price) : '',
    cost: slot.cost != null ? String(slot.cost) : '',
  });
  const errors = useFormErrors(PRICE_FIELDS);
  const [setPrintPrice, { loading }] = useMutation(SetPrintPriceDocument, { refetchQueries: [PricingDocument] });

  async function submit() {
    const parsed = printPriceSchema.safeParse(values);
    if (!parsed.success) return errors.showInvalid(parsed.error);
    const input = { printSize: slot.printSize, sides: slot.sides, ...parsed.data };
    if (await errors.attempt(() => setPrintPrice({ variables: { input } }))) onClose();
  }

  return (
    <FormDialog
      open
      onClose={onClose}
      title={`${slot.printSize} print, ${sidesLabel(slot.sides).toLowerCase()}`}
      description="Charged per shirt, on top of the shirt's own price."
      submitLabel="Save price"
      loading={loading}
      formError={errors.formError}
      onSubmit={submit}
    >
      <SimpleGrid columns={{ base: 1, sm: 2 }} gap="5">
        <MoneyField
          label="Price"
          value={values.price}
          onChange={(price) => setValues((v) => ({ ...v, price }))}
          error={errors.fieldErrors.price}
        />
        <MoneyField
          label="Cost"
          helper="Film, powder and ink"
          value={values.cost}
          onChange={(cost) => setValues((v) => ({ ...v, cost }))}
          error={errors.fieldErrors.cost}
        />
      </SimpleGrid>
    </FormDialog>
  );
}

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
      open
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
