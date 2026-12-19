'use client';

import { useApolloClient, useMutation, useQuery } from '@apollo/client/react';
import { Button, Field, HStack, SimpleGrid, Stack, Text } from '@chakra-ui/react';
import { useState } from 'react';
import { FormDialog } from '@/components/form-dialog';
import { CountField, SegmentedControl, SelectField, TextField } from '@/components/form/fields';
import { ProductsDocument } from '@/features/catalogue/documents';
import { useFormErrors } from '@/lib/forms/use-form-errors';
import { useMessage, useT } from '@/lib/i18n/i18n';
import { formatAmount } from '@/lib/money';
import { productOptions, SIZES } from '@/lib/validation/catalogue';
import {
  ADJUST_REASONS,
  adjustSchema,
  emptyQuantities,
  receiveSchema,
  type AdjustValues,
  type ReceiveValues,
} from '@/lib/validation/stock';
import { AdjustStockDocument, LowStockDocument, ReceiveStockDocument, StockDocument } from './documents';
import { variantLabel, type Variant } from './stock';
import { notifySaved } from '@/components/toaster';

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
  const t = useT();
  const translated = useMessage();

  async function submit() {
    const parsed = receiveSchema.safeParse({ ...values, productId: chosenId });
    if (!parsed.success) return errors.showInvalid(parsed.error);
    if (await errors.attempt(() => receive({ variables: { input: parsed.data } }))) {
      notifySaved(t('toast.stockReceived'));
      onClose();
    }
  }

  return (
    <FormDialog
      onClose={onClose}
      title={t('stock.receive')}
      description={t('stock.receiveHint')}
      submitLabel={t('stock.receiveSubmit')}
      loading={loading}
      formError={errors.formError}
      onSubmit={submit}
    >
      {products && products.length === 0 ? (
        <Text color="fg.muted">{t('stock.addProductFirst')}</Text>
      ) : (
        <SelectField
          label={t('stock.product')}
          value={chosenId}
          options={productOptions(products ?? [])}
          onChange={(id) => setValues((v) => ({ ...v, productId: id }))}
          error={errors.fieldErrors.productId}
        />
      )}
      <Stack gap="2">
        <TextField
          label={t('stock.colour')}
          name="colour"
          placeholder={t('stock.colourExample')}
          value={values.colour}
          onChange={(colour) => setValues((v) => ({ ...v, colour }))}
          error={errors.fieldErrors.colour}
        />
        {knownColours && knownColours.length > 0 && (
          <HStack gap="1.5" flexWrap="wrap">
            <Text fontSize="sm" color="fg.muted">
              {t('stock.inStock')}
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
        <Field.Label fontWeight="semibold">{t('stock.howManyArrived')}</Field.Label>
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
        <Field.ErrorText>{errors.fieldErrors.quantities && translated(errors.fieldErrors.quantities)}</Field.ErrorText>
      </Field.Root>
      <TextField
        label={t('common.noteOptional')}
        name="note"
        placeholder={t('stock.noteExample')}
        value={values.note}
        onChange={(note) => setValues((v) => ({ ...v, note }))}
        error={errors.fieldErrors.note}
      />
    </FormDialog>
  );
}

const ADJUST_FIELDS = ['count', 'note'] as const;

/** Fixes one size and colour after a count, or writes off spoiled shirts. */
export function AdjustStockDialog({ variant, onClose }: { variant: Variant; onClose: () => void }) {
  const [values, setValues] = useState<AdjustValues>({ reason: 'ADJUST', count: '', note: '' });
  const errors = useFormErrors(ADJUST_FIELDS);
  const [adjust, { loading }] = useMutation(AdjustStockDocument, { refetchQueries: [LowStockDocument] });
  const client = useApolloClient();
  const counting = values.reason === 'ADJUST';
  const change = counting && values.count !== '' ? Number(values.count) - variant.onHand : null;
  const t = useT();

  async function submit() {
    const parsed = adjustSchema(variant.onHand).safeParse(values);
    if (!parsed.success) return errors.showInvalid(parsed.error);
    // The change is worked out from the on-hand figure shown; the server refuses it if stock moved since.
    const input = { variantId: variant.id, ...parsed.data, ...(counting ? { expectedOnHand: variant.onHand } : {}) };
    if (await errors.attempt(() => adjust({ variables: { input } }))) {
      notifySaved(t('toast.stockAdjusted'));
      return onClose();
    }
    // Show the figure as it is now, so the count can be checked against it and saved again.
    await client.refetchQueries({ include: [StockDocument] });
  }

  return (
    <FormDialog
      onClose={onClose}
      title={t('stock.correctTitle', { sku: variant.sku })}
      description={variantLabel(variant)}
      submitLabel={counting ? t('stock.saveCount') : t('stock.writeOff')}
      danger={!counting}
      loading={loading}
      formError={errors.formError}
      onSubmit={submit}
    >
      <HStack gap="4" fontSize="sm" color="fg.muted" flexWrap="wrap">
        <Text>
          {t('stock.onHand')} <b>{formatAmount(variant.onHand)}</b>
        </Text>
        <Text>
          {t('stock.heldForOrders')} <b>{formatAmount(variant.reserved)}</b>
        </Text>
        <Text>
          {t('stock.available')} <b>{formatAmount(variant.available)}</b>
        </Text>
      </HStack>
      <SegmentedControl
        label={t('stock.kindLabel')}
        value={values.reason}
        options={ADJUST_REASONS.map((reason) => ({ value: reason, label: t(`stock.kind.${reason}`) }))}
        onChange={(reason) => setValues((v) => ({ ...v, reason, count: '' }))}
      />
      <CountField
        label={counting ? t('stock.counted') : t('stock.howManySpoiled')}
        {...(change !== null && change !== 0
          ? { helper: t('stock.change', { change: `${change > 0 ? '+' : '−'}${formatAmount(Math.abs(change))}` }) }
          : {})}
        value={values.count}
        onChange={(count) => setValues((v) => ({ ...v, count }))}
        error={errors.fieldErrors.count}
      />
      <TextField
        label={t('common.why')}
        name="note"
        placeholder={counting ? t('stock.whyCount') : t('stock.whySpoiled')}
        value={values.note}
        onChange={(note) => setValues((v) => ({ ...v, note }))}
        error={errors.fieldErrors.note}
      />
    </FormDialog>
  );
}
