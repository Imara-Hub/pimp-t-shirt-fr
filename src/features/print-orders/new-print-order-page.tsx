'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import { Box, Button, Card, Flex, Grid, HStack, SimpleGrid, Skeleton, Stack, Text } from '@chakra-ui/react';
import { Printer } from 'lucide-react';
import NextLink from 'next/link';
import { useState, type ReactNode } from 'react';
import { AmountRow } from '@/components/amount-row';
import { ViewDialog } from '@/components/dialog-shell';
import { ErrorAlert } from '@/components/error-alert';
import { CountField, DateField, SegmentedControl, SelectField, TextField } from '@/components/form/fields';
import { LabeledSwitch } from '@/components/labeled-switch';
import { PageHeader } from '@/components/page-header';
import { PaymentRows } from '@/components/payment-rows';
import type { Customer } from '@/features/customers/customer-dialogs';
import { CustomerPicker } from '@/features/sales/customer-picker';
import { MyShiftDocument } from '@/features/shifts/documents';
import { LowStockDocument, StockDocument } from '@/features/stock/documents';
import { groupStock, type ProductStock } from '@/features/stock/stock';
import type { PrintSize } from '@/gql/graphql';
import { useFormErrors } from '@/lib/forms/use-form-errors';
import { readGraphQLError } from '@/lib/graphql/errors';
import { useMessage, useT, type Translate } from '@/lib/i18n/i18n';
import { formatMoney } from '@/lib/money';
import { CASH_ROW, sumPayments, toPayments, type PaymentRow } from '@/lib/payments';
import { shopToday } from '@/lib/time';
import { useDebouncedValue } from '@/lib/use-debounced-value';
import { useRequestId } from '@/lib/use-request-id';
import { SIZES } from '@/lib/validation/catalogue';
import {
  DEFAULT_DEPOSIT_PERCENT,
  DTF_SHEET_PRICE,
  DTF_SHEET_SIZE,
  dueDateTime,
  PRINT_POSITIONS,
  PRINT_SIZES,
  printOrderSchema,
  priceSpec,
  type PrintOrderValues,
} from '@/lib/validation/print-order';
import { DesignUpload } from './design-upload';
import { CreatePrintOrderDocument, QuotePrintOrderDocument } from './documents';
import { lineLabel, paymentProblem, paymentsToSend, type PrintOrder } from './print-order';
import { PrintOrderDetails } from './print-order-parts';

const EMPTY: PrintOrderValues = {
  customerId: '',
  productId: '',
  colour: '',
  quantities: {},
  placements: { FRONT: '', BACK: '', SLEEVE: '' },
  sheets: '1',
  designUrl: '',
  notes: '',
  dueDate: '',
  rush: false,
  depositPercent: String(DEFAULT_DEPOSIT_PERCENT),
};

const FIELDS = [
  'customerId',
  'productId',
  'colour',
  'sizes',
  'placements',
  'sheets',
  'designUrl',
  'notes',
  'dueDate',
  'depositPercent',
  'payments',
] as const;

const printSizeOptions = (t: Translate): { value: PrintSize | ''; label: string }[] => [
  { value: '', label: t('newOrder.none') },
  ...PRINT_SIZES.map((size) => ({ value: size, label: size })),
];

export function NewPrintOrderPage() {
  const [values, setValues] = useState<PrintOrderValues>(EMPTY);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [rows, setRows] = useState<PaymentRow[]>([CASH_ROW]);
  const [taken, setTaken] = useState<PrintOrder | null>(null);
  const errors = useFormErrors(FIELDS);
  const requestId = useRequestId();
  const t = useT();
  const stock = useQuery(StockDocument, { variables: { productId: null, search: null }, fetchPolicy: 'cache-and-network' });
  const [create, { loading }] = useMutation(CreatePrintOrderDocument, {
    refetchQueries: [StockDocument, LowStockDocument, MyShiftDocument],
  });

  const set = (change: Partial<PrintOrderValues>) => setValues((current) => ({ ...current, ...change }));
  const products = stock.data ? groupStock(stock.data.stock) : null;
  const product = products?.find((candidate) => candidate.product.id === values.productId);

  // Ask the server for the price once the form has settled, never from the screen's own sums.
  const spec = priceSpec(values);
  const settledSpec = useDebouncedValue(JSON.stringify(spec));
  const quote = useQuery(QuotePrintOrderDocument, {
    variables: { input: JSON.parse(settledSpec) },
    skip: settledSpec === 'null',
  });
  const quoted = spec ? (quote.data ?? quote.previousData)?.quotePrintOrder : undefined;
  const payments = toPayments(rows, null);
  const problem = quoted ? paymentProblem(t, payments, { min: quoted.depositDue, max: quoted.total }) : null;

  async function submit() {
    const parsed = printOrderSchema.safeParse({ ...values, customerId: customer?.id ?? '' });
    if (!parsed.success) return errors.showInvalid(parsed.error);
    if (!spec || !customer || problem) return;
    const input = {
      ...spec,
      customerId: customer.id,
      colour: values.colour,
      designUrl: values.designUrl || null,
      notes: values.notes.trim() || null,
      dueDate: dueDateTime(values.dueDate),
      payments: paymentsToSend(payments),
    };
    const clientRequestId = requestId.for(input);
    let order: PrintOrder | undefined;
    const ok = await errors.attempt(async () => {
      order = (await create({ variables: { input: { ...input, clientRequestId } } })).data?.createPrintOrder;
    });
    if (ok && order) setTaken(order);
  }

  function startOver() {
    setValues(EMPTY);
    setCustomer(null);
    setRows([CASH_ROW]);
    setTaken(null);
    requestId.reset();
    errors.clear();
  }

  return (
    <>
      <PageHeader title={t('newOrder.title')} description={t('newOrder.description')} />
      <Grid templateColumns={{ base: '1fr', lg: 'minmax(0, 1fr) 400px' }} gap="5" alignItems="start">
        <Stack gap="5">
          <Section title={t('newOrder.customer')}>
            <CustomerPicker value={customer} onChange={setCustomer} />
            <FieldError message={errors.fieldErrors.customerId} />
          </Section>

          <Section title={t('newOrder.shirts')}>
            {!products ? (
              <Skeleton height="24" borderRadius="xl" />
            ) : (
              <ShirtFields values={values} products={products} product={product} errors={errors.fieldErrors} onChange={set} />
            )}
          </Section>

          <Section title={t('newOrder.print')}>
            <Stack gap="3">
              {PRINT_POSITIONS.map((position) => (
                <Flex key={position} justifyContent="space-between" alignItems="center" gap="3" flexWrap="wrap">
                  <Text fontWeight="medium">{t(`position.${position}`)}</Text>
                  <SegmentedControl
                    label={t('newOrder.printSize', { position: t(`position.${position}`) })}
                    value={values.placements[position]}
                    options={printSizeOptions(t)}
                    onChange={(printSize) => set({ placements: { ...values.placements, [position]: printSize } })}
                  />
                </Flex>
              ))}
              <FieldError message={errors.fieldErrors.placements} />
            </Stack>
            <CountField
              label={t('newOrder.sheets')}
              helper={t('newOrder.sheetsHelp', { size: DTF_SHEET_SIZE, price: formatMoney(DTF_SHEET_PRICE) })}
              value={values.sheets}
              onChange={(sheets) => set({ sheets })}
              error={errors.fieldErrors.sheets}
            />
            <TextField
              label={t('newOrder.designLink')}
              name="designUrl"
              placeholder={t('newOrder.designExample')}
              value={values.designUrl}
              onChange={(designUrl) => set({ designUrl })}
              error={errors.fieldErrors.designUrl}
            />
            <DesignUpload url={values.designUrl} onUploaded={(designUrl) => set({ designUrl })} />
            <TextField
              label={t('newOrder.notes')}
              name="notes"
              placeholder={t('newOrder.notesExample')}
              value={values.notes}
              onChange={(notes) => set({ notes })}
              error={errors.fieldErrors.notes}
            />
          </Section>

          <Section title={t('newOrder.when')}>
            <SimpleGrid columns={{ base: 1, sm: 2 }} gap="4" alignItems="end">
              <DateField
                label={t('newOrder.due')}
                value={values.dueDate}
                min={shopToday()}
                onChange={(dueDate) => set({ dueDate })}
                error={errors.fieldErrors.dueDate}
              />
              <LabeledSwitch
                label={t('newOrder.rush')}
                checked={values.rush}
                onChange={(rush) => set({ rush })}
                paddingBottom="3"
              />
            </SimpleGrid>
          </Section>
        </Stack>

        <Card.Root borderRadius="xl" borderColor="border.muted" boxShadow="xs" position={{ lg: 'sticky' }} top={{ lg: '4' }}>
          <Card.Body gap="5">
            <Stack gap="2">
              <Text fontWeight="bold" fontSize="lg">
                {t('newOrder.price')}
              </Text>
              {!spec ? (
                <Text color="fg.muted">{t('newOrder.pickFirst')}</Text>
              ) : quote.error ? (
                <ErrorAlert message={readGraphQLError(quote.error).message} />
              ) : !quoted ? (
                <Skeleton height="16" borderRadius="xl" />
              ) : (
                <>
                  {quoted.lines.map((line, index) => (
                    <AmountRow key={index} left={lineLabel(t, line)} right={formatMoney(line.lineTotal)} />
                  ))}
                  <Flex justifyContent="space-between" fontWeight="bold" fontSize="xl" paddingTop="2">
                    <Text>{t('common.total')}</Text>
                    <Text data-testid="print-order-total">{formatMoney(quoted.total)}</Text>
                  </Flex>
                </>
              )}
            </Stack>

            <HStack gap="3" alignItems="flex-end">
              <Box width="28">
                <CountField
                  label={t('newOrder.depositPercent')}
                  value={values.depositPercent}
                  onChange={(depositPercent) => set({ depositPercent })}
                  error={errors.fieldErrors.depositPercent}
                />
              </Box>
              {quoted && (
                <Stack gap="1" paddingBottom="2">
                  <Text fontSize="sm" color="fg.muted">
                    {t('newOrder.depositDue')}
                  </Text>
                  <Text fontWeight="bold" data-testid="deposit-due">
                    {formatMoney(quoted.depositDue)}
                  </Text>
                </Stack>
              )}
            </HStack>

            <PaymentRows rows={rows} onChange={setRows} error={errors.fieldErrors.payments} />
            {quoted && rows.length === 1 && (
              <HStack gap="2">
                <Button size="xs" variant="outline" onClick={() => setRows([{ ...CASH_ROW, ...rows[0], amount: String(quoted.depositDue) }])}>
                  {t('newOrder.deposit')}
                </Button>
                <Button size="xs" variant="outline" onClick={() => setRows([{ ...CASH_ROW, ...rows[0], amount: String(quoted.total) }])}>
                  {t('newOrder.payFull')}
                </Button>
              </HStack>
            )}
            {quoted && (
              <AmountRow left={t('newOrder.leftAtPickup')} right={formatMoney(Math.max(quoted.total - sumPayments(payments), 0))} />
            )}

            <ErrorAlert message={errors.formError} />
            <Stack gap="2">
              <Button size="xl" fontWeight="bold" loading={loading} disabled={problem !== null} onClick={() => void submit()}>
                <Printer />
                {t('newOrder.take')}
              </Button>
              {problem && (
                <Text fontSize="sm" color="fg.muted" textAlign="center">
                  {problem}
                </Text>
              )}
            </Stack>
          </Card.Body>
        </Card.Root>
      </Grid>

      {taken && (
        <ViewDialog
          title={t('newOrder.taken', { number: taken.number })}
          description={t('newOrder.takenHint')}
          onClose={startOver}
          footer={
            <>
              <Button asChild variant="outline">
                <NextLink href="/print-orders">{t('orders.all')}</NextLink>
              </Button>
              <Button onClick={startOver}>{t('orders.new')}</Button>
            </>
          }
        >
          <PrintOrderDetails order={taken} />
        </ViewDialog>
      )}
    </>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card.Root borderRadius="xl" borderColor="border.muted" boxShadow="xs">
      <Card.Body gap="4">
        <Text fontWeight="bold" fontSize="lg">
          {title}
        </Text>
        {children}
      </Card.Body>
    </Card.Root>
  );
}

function FieldError({ message }: { message: string | undefined }) {
  const translated = useMessage();
  return message ? (
    <Text color="fg.error" fontSize="sm">
      {translated(message)}
    </Text>
  ) : null;
}

/** The shirt, its colour and how many of each size, limited to what is on the shelf. */
function ShirtFields({
  values,
  products,
  product,
  errors,
  onChange,
}: {
  values: PrintOrderValues;
  products: ProductStock[];
  product: ProductStock | undefined;
  errors: Partial<Record<(typeof FIELDS)[number], string>>;
  onChange: (change: Partial<PrintOrderValues>) => void;
}) {
  const colour = product?.colours.find((row) => row.colour === values.colour);
  const t = useT();
  return (
    <Stack gap="4">
      <SimpleGrid columns={{ base: 1, sm: 2 }} gap="4">
        <SelectField
          label={t('newOrder.shirt')}
          value={values.productId}
          options={[
            { value: '', label: t('newOrder.pickShirt') },
            ...products.map(({ product: p }) => ({ value: p.id, label: p.name })),
          ]}
          onChange={(productId) => onChange({ productId, colour: '', quantities: {} })}
          error={errors.productId}
        />
        <SelectField
          label={t('newOrder.colour')}
          value={values.colour}
          options={[
            { value: '', label: product ? t('newOrder.pickColour') : t('newOrder.pickShirtFirst') },
            ...(product?.colours.map((row) => ({ value: row.colour, label: row.colour })) ?? []),
          ]}
          onChange={(picked) => onChange({ colour: picked, quantities: {} })}
          error={errors.colour}
        />
      </SimpleGrid>
      {colour && (
        <SimpleGrid columns={{ base: 3, md: 6 }} gap="3">
          {SIZES.flatMap((size) => {
            const variant = colour.sizes[size];
            if (!variant) return [];
            return [
              <CountField
                key={size}
                label={size}
                value={values.quantities[size] ?? ''}
                onChange={(quantity) => onChange({ quantities: { ...values.quantities, [size]: quantity } })}
                helper={t('newOrder.free', { count: variant.available })}
              />,
            ];
          })}
        </SimpleGrid>
      )}
      <FieldError message={errors.sizes} />
    </Stack>
  );
}
