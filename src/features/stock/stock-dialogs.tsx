'use client';

import { useApolloClient, useMutation, useQuery } from '@apollo/client/react';
import { Button, Field, HStack, IconButton, SimpleGrid, Stack, Text } from '@chakra-ui/react';
import { Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { FormDialog } from '@/components/form-dialog';
import { CountField, focusNextOnEnter, SegmentedControl, SelectField, TextField } from '@/components/form/fields';
import { ProductsDocument } from '@/features/catalogue/documents';
import { useFormErrors } from '@/lib/forms/use-form-errors';
import { useMessage, useT } from '@/lib/i18n/i18n';
import { formatAmount } from '@/lib/money';
import { colourKey, DEFAULT_HEX, MAX_COLOURS, productOptions, SIZES } from '@/lib/validation/catalogue';
import { colourHex } from '@/lib/colours';
import { ColourChoice, LISTED_OPTIONS, type ColourOption } from '@/features/catalogue/colours-field';
import {
  ADJUST_REASONS,
  adjustSchema,
  checkDelivery,
  emptyQuantities,
  type AdjustValues,
  type DeliveryCheck,
  type DeliveryRow,
} from '@/lib/validation/stock';
import { AdjustStockDocument, LowStockDocument, ReceiveDeliveryDocument, StockDocument } from './documents';
import { variantLabel, type Variant } from './stock';
import { notifySaved } from '@/components/toaster';

/** A colour row, new or one of the product's colours (blank counts), with a stable key for React. */
interface Row extends DeliveryRow {
  id: number;
}

let nextRowId = 0;
const blankRow = (colour = '', hex = DEFAULT_HEX): Row => ({
  id: nextRowId++,
  colour,
  hex,
  quantities: emptyQuantities(),
});

/** One row per colour the product has (blank counts), or one empty row for a product with none. */
const rowsFor = (colours: readonly { name: string; hex?: string | null }[]): Row[] =>
  colours.length ? colours.map((c) => blankRow(c.name, colourHex(c.name, c.hex) ?? DEFAULT_HEX)) : [blankRow()];

/**
 * A delivery of one product: every colour and size that arrived, in one go (all or nothing). Starts with a
 * row per colour of the product; "Add colour" adds another (a new colour is added to the product).
 * `productId` picks the product to start with.
 */
export function ReceiveStockDialog({ productId, onClose }: { productId?: string; onClose: () => void }) {
  const t = useT();
  const translated = useMessage();
  // Refreshed on open: a product added a moment ago on Products must be in the list.
  const products = useQuery(ProductsDocument, { fetchPolicy: 'cache-and-network' }).data?.products;
  const [pickedId, setPickedId] = useState(productId ?? '');
  // Until a product is picked, the first one in the list is shown as chosen.
  const chosenId = pickedId || products?.[0]?.id || '';
  const knownColours = products?.find((product) => product.id === chosenId)?.colours;
  // The rows belong to the product they were made for; another product starts again from its colours.
  const [edited, setEdited] = useState<{ productId: string; rows: Row[] } | null>(null);
  // Made once per product (stable row ids), until the first change keeps them in `edited`.
  const startRows = useMemo(() => rowsFor(knownColours ?? []), [knownColours]);
  const rows = edited?.productId === chosenId ? edited.rows : startRows;
  const [note, setNote] = useState('');
  const [problems, setProblems] = useState<Extract<DeliveryCheck, { ok: false }> | null>(null);
  const errors = useFormErrors(['productId'] as const);
  const [receive, { loading }] = useMutation(ReceiveDeliveryDocument, {
    refetchQueries: [StockDocument, LowStockDocument],
  });

  const known = new Set((knownColours ?? []).map((c) => c.key));
  // The product's colours first, then the listed ones it does not have yet (receiving one adds it).
  const colourOptions: ColourOption[] = [
    ...(knownColours ?? []).map((c) => ({ name: c.name, hex: c.hex })),
    ...LISTED_OPTIONS.filter((c) => !known.has(colourKey(c.name))).map((c) => ({ ...c, note: t('stock.newTag') })),
  ];
  const shirts = rows.reduce((sum, row) => sum + SIZES.reduce((n, size) => n + Number(row.quantities[size] || 0), 0), 0);

  const setRows = (change: (rows: Row[]) => Row[]) => {
    setEdited({ productId: chosenId, rows: change(rows) });
    setProblems(null);
  };
  const changeRow = (id: number, change: Partial<Row>) =>
    setRows((current) => current.map((row) => (row.id === id ? { ...row, ...change } : row)));

  async function submit() {
    if (!chosenId) return;
    const checked = checkDelivery(rows, note, known);
    if (!checked.ok) return setProblems(checked);
    const input = { productId: chosenId, colours: checked.colours, note: checked.note };
    if (await errors.attempt(() => receive({ variables: { input } }))) {
      notifySaved(t('toast.stockReceived'));
      onClose();
    }
  }

  return (
    <FormDialog
      onClose={onClose}
      title={t('stock.receive')}
      description={t('stock.receiveHint')}
      submitLabel={shirts > 0 ? t('stock.receiveSubmitCount', { count: formatAmount(shirts) }) : t('stock.receiveSubmit')}
      loading={loading}
      formError={errors.formError ?? (problems?.form ? translated(problems.form) : null)}
      onSubmit={submit}
      size="lg"
    >
      {products && products.length === 0 ? (
        <Text color="fg.muted">{t('stock.addProductFirst')}</Text>
      ) : (
        <SelectField
          label={t('stock.product')}
          value={chosenId}
          options={productOptions(products ?? [])}
          onChange={(id) => {
            setPickedId(id);
            setProblems(null);
          }}
          error={errors.fieldErrors.productId}
        />
      )}
      {/* Enter (the phone's "Next") goes from one count to the next, then on to the note. */}
      <Stack
        gap="3"
        onKeyDown={(event) =>
          focusNextOnEnter(event, () => document.querySelector<HTMLInputElement>('[role="dialog"] input[name="note"]'))
        }
      >
        <Text fontWeight="semibold">{t('stock.howManyArrived')}</Text>
        {rows.map((row, index) => {
          const problem = problems?.rows[index];
          const isNew = colourKey(row.colour) !== '' && !known.has(colourKey(row.colour));
          const name = row.colour.trim() || t('stock.colourN', { n: index + 1 });
          return (
            <Stack
              key={row.id}
              role="group"
              aria-label={name}
              data-testid="delivery-row"
              gap="3"
              padding="3"
              borderWidth="1px"
              borderRadius="xl"
            >
              <HStack gap="2" alignItems="start">
                <Field.Root invalid={Boolean(problem?.colour)} flex="1" minWidth="0">
                  <ColourChoice
                    label={t('stock.colourN', { n: index + 1 })}
                    hideLabel
                    value={{ name: row.colour, hex: row.hex, other: row.other ?? false }}
                    options={colourOptions}
                    onChange={(next) => changeRow(row.id, { colour: next.name, hex: next.hex, other: next.other === true })}
                  />
                  {isNew && !problem?.colour && <Field.HelperText>{t('stock.newColourHint')}</Field.HelperText>}
                  <Field.ErrorText>{problem?.colour && translated(problem.colour)}</Field.ErrorText>
                </Field.Root>
                {rows.length > 1 && (
                  <IconButton
                    aria-label={t('stock.removeRow', { name })}
                    variant="ghost"
                    size="lg"
                    onClick={() => setRows((current) => current.filter((r) => r.id !== row.id))}
                  >
                    <Trash2 />
                  </IconButton>
                )}
              </HStack>
              <Field.Root invalid={Boolean(problem?.quantities)}>
                <SimpleGrid columns={{ base: 3, sm: 6 }} gap="3" width="full">
                  {SIZES.map((size) => (
                    <CountField
                      key={size}
                      nextOnEnter
                      label={size}
                      value={row.quantities[size]}
                      onChange={(count) => changeRow(row.id, { quantities: { ...row.quantities, [size]: count } })}
                    />
                  ))}
                </SimpleGrid>
                <Field.ErrorText>{problem?.quantities && translated(problem.quantities)}</Field.ErrorText>
              </Field.Root>
            </Stack>
          );
        })}
        <Button
          variant="outline"
          alignSelf="start"
          disabled={rows.length >= MAX_COLOURS}
          onClick={() => setRows((current) => [...current, blankRow()])}
        >
          <Plus /> {t('stock.addColourRow')}
        </Button>
      </Stack>
      <TextField
        label={t('common.noteOptional')}
        name="note"
        placeholder={t('stock.noteExample')}
        value={note}
        onChange={(value) => {
          setNote(value);
          setProblems(null);
        }}
        error={problems?.note}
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
