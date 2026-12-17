'use client';

import { useApolloClient, useMutation, useQuery } from '@apollo/client/react';
import { Button, Field, HStack, SimpleGrid, Stack, Text } from '@chakra-ui/react';
import { useState } from 'react';
import { FormDialog } from '@/components/form-dialog';
import { CountField, SegmentedControl, SelectField, TextField } from '@/components/form/fields';
import { ProductsDocument } from '@/features/catalogue/documents';
import { useFormErrors } from '@/lib/forms/use-form-errors';
import { formatAmount } from '@/lib/money';
import { productOptions, SIZES } from '@/lib/validation/catalogue';
import {
  adjustSchema,
  emptyQuantities,
  receiveSchema,
  type AdjustValues,
  type ReceiveValues,
} from '@/lib/validation/stock';
import { AdjustStockDocument, LowStockDocument, ReceiveStockDocument, StockDocument } from './documents';
import { variantLabel, type Variant } from './stock';

const RECEIVE_FIELDS = ['productId', 'colour', 'quantities', 'note'] as const;

/** A delivery of one colour, in any sizes. `productId` picks the product to start with. */
export function ReceiveStockDialog({ productId, onClose }: { productId?: string; onClose: () => void }) {
  // Refreshed on open: a product added a moment ago on Products must be in the list.
  const products = useQuery(ProductsDocument, { fetchPolicy: 'cache-and-network' }).data?.products;
  const [values, setValues] = useState<ReceiveValues>({
    productId: productId ?? '',
    colour: '',
    quantities: emptyQuantities(),
    note: '',
  });
  // Until a product is picked, the first one in the list is shown as chosen.
  const chosenId = values.productId || products?.[0]?.id || '';
  const knownColours = useQuery(StockDocument, { variables: { productId: chosenId, search: null }, skip: !chosenId })
    .data?.stock.map((variant) => variant.colour)
    .filter((colour, index, all) => all.indexOf(colour) === index);
  const errors = useFormErrors(RECEIVE_FIELDS);
  const [receive, { loading }] = useMutation(ReceiveStockDocument, {
    refetchQueries: [StockDocument, LowStockDocument],
  });

  async function submit() {
    const parsed = receiveSchema.safeParse({ ...values, productId: chosenId });
    if (!parsed.success) return errors.showInvalid(parsed.error);
    if (await errors.attempt(() => receive({ variables: { input: parsed.data } }))) onClose();
  }

  return (
    <FormDialog
      onClose={onClose}
      title="Receive stock"
      description="One colour at a time. Leave a size empty if none arrived."
      submitLabel="Add to stock"
      loading={loading}
      formError={errors.formError}
      onSubmit={submit}
    >
      {products && products.length === 0 ? (
        <Text color="fg.muted">Add a product first: stock is received into a product.</Text>
      ) : (
        <SelectField
          label="Product"
          value={chosenId}
          options={productOptions(products ?? [])}
          onChange={(id) => setValues((v) => ({ ...v, productId: id }))}
          error={errors.fieldErrors.productId}
        />
      )}
      <Stack gap="2">
        <TextField
          label="Colour"
          name="colour"
          placeholder="e.g. Navy blue"
          value={values.colour}
          onChange={(colour) => setValues((v) => ({ ...v, colour }))}
          error={errors.fieldErrors.colour}
        />
        {knownColours && knownColours.length > 0 && (
          <HStack gap="1.5" flexWrap="wrap">
            <Text fontSize="sm" color="fg.muted">
              In stock:
            </Text>
            {knownColours.map((colour) => (
              <Button key={colour} size="2xs" variant="outline" borderRadius="full" onClick={() => setValues((v) => ({ ...v, colour }))}>
                {colour}
              </Button>
            ))}
          </HStack>
        )}
      </Stack>
      <Field.Root invalid={Boolean(errors.fieldErrors.quantities)}>
        <Field.Label fontWeight="semibold">How many arrived</Field.Label>
        <SimpleGrid columns={{ base: 3, sm: 6 }} gap="3" width="full">
          {SIZES.map((size) => (
            <CountField
              key={size}
              label={size}
              value={values.quantities[size]}
              onChange={(count) => setValues((v) => ({ ...v, quantities: { ...v.quantities, [size]: count } }))}
            />
          ))}
        </SimpleGrid>
        <Field.ErrorText>{errors.fieldErrors.quantities}</Field.ErrorText>
      </Field.Root>
      <TextField
        label="Note (optional)"
        name="note"
        placeholder="e.g. Supplier invoice 42"
        value={values.note}
        onChange={(note) => setValues((v) => ({ ...v, note }))}
        error={errors.fieldErrors.note}
      />
    </FormDialog>
  );
}

const ADJUST_FIELDS = ['count', 'note'] as const;

const KIND_OPTIONS = [
  { value: 'ADJUST', label: 'Count correction' },
  { value: 'SPOILAGE', label: 'Spoiled' },
] as const;

/** Fixes one size and colour after a count, or writes off spoiled shirts. */
export function AdjustStockDialog({ variant, onClose }: { variant: Variant; onClose: () => void }) {
  const [values, setValues] = useState<AdjustValues>({ reason: 'ADJUST', count: '', note: '' });
  const errors = useFormErrors(ADJUST_FIELDS);
  const [adjust, { loading }] = useMutation(AdjustStockDocument, { refetchQueries: [LowStockDocument] });
  const client = useApolloClient();
  const counting = values.reason === 'ADJUST';
  const change = counting && values.count !== '' ? Number(values.count) - variant.onHand : null;

  async function submit() {
    const parsed = adjustSchema(variant.onHand).safeParse(values);
    if (!parsed.success) return errors.showInvalid(parsed.error);
    // The change is worked out from the on-hand figure shown; the server refuses it if stock moved since.
    const input = { variantId: variant.id, ...parsed.data, ...(counting ? { expectedOnHand: variant.onHand } : {}) };
    if (await errors.attempt(() => adjust({ variables: { input } }))) return onClose();
    // Show the figure as it is now, so the count can be checked against it and saved again.
    await client.refetchQueries({ include: [StockDocument] });
  }

  return (
    <FormDialog
      onClose={onClose}
      title={`Correct ${variant.sku}`}
      description={variantLabel(variant)}
      submitLabel={counting ? 'Save count' : 'Write off'}
      danger={!counting}
      loading={loading}
      formError={errors.formError}
      onSubmit={submit}
    >
      <HStack gap="4" fontSize="sm" color="fg.muted" flexWrap="wrap">
        <Text>
          On hand <b>{formatAmount(variant.onHand)}</b>
        </Text>
        <Text>
          Held for orders <b>{formatAmount(variant.reserved)}</b>
        </Text>
        <Text>
          Available <b>{formatAmount(variant.available)}</b>
        </Text>
      </HStack>
      <SegmentedControl
        label="Kind of correction"
        value={values.reason}
        options={KIND_OPTIONS}
        onChange={(reason) => setValues((v) => ({ ...v, reason, count: '' }))}
      />
      <CountField
        label={counting ? 'Counted on the shelf' : 'How many were spoiled'}
        {...(change !== null && change !== 0 ? { helper: `Change: ${change > 0 ? '+' : '−'}${formatAmount(Math.abs(change))}` } : {})}
        value={values.count}
        onChange={(count) => setValues((v) => ({ ...v, count }))}
        error={errors.fieldErrors.count}
      />
      <TextField
        label="Why"
        name="note"
        placeholder={counting ? 'e.g. Counted after closing' : 'e.g. Ink stain on the front'}
        value={values.note}
        onChange={(note) => setValues((v) => ({ ...v, note }))}
        error={errors.fieldErrors.note}
      />
    </FormDialog>
  );
}
