'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import {
  Badge,
  Box,
  Button,
  Card,
  Flex,
  Grid,
  HStack,
  IconButton,
  Skeleton,
  Stack,
  Text,
  Wrap,
} from '@chakra-ui/react';
import { Minus, Plus, ShoppingCart, Trash2, Warehouse } from 'lucide-react';
import { useRef, useState } from 'react';
import { ViewDialog } from '@/components/dialog-shell';
import { EmptyNotice } from '@/components/empty-notice';
import { ErrorAlert } from '@/components/error-alert';
import { MoneyField, SelectField, TextField } from '@/components/form/fields';
import { PageHeader } from '@/components/page-header';
import { SearchBox } from '@/components/search-box';
import type { Customer } from '@/features/customers/customer-dialogs';
import { MyShiftDocument } from '@/features/shifts/documents';
import { WithOpenShift } from '@/features/shifts/shift-parts';
import { LowStockDocument, StockDocument } from '@/features/stock/documents';
import { groupStock, type Variant } from '@/features/stock/stock';
import { useFormErrors } from '@/lib/forms/use-form-errors';
import { readGraphQLError } from '@/lib/graphql/errors';
import { formatMoney } from '@/lib/money';
import { PAYMENT_OPTIONS } from '@/lib/payments';
import { useDebouncedValue } from '@/lib/use-debounced-value';
import { SIZES } from '@/lib/validation/catalogue';
import {
  addToCart,
  cartTotal,
  changeDue,
  hasReference,
  paymentsFor,
  saleProblem,
  setQuantity,
  type CartLine,
  type PaymentRow,
  type Sale,
} from './cart';
import { CustomerPicker } from './customer-picker';
import { CreateSaleDocument } from './documents';
import { SaleDetails } from './sale-parts';

export function SellPage() {
  return (
    <>
      <PageHeader title="Sell" description="Tap shirts to add them, take payment, and complete the sale." />
      <WithOpenShift>{() => <Till />}</WithOpenShift>
    </>
  );
}

const FIELDS = ['lines', 'payments'] as const;
const FIRST_PAYMENT: PaymentRow = { method: 'CASH', amount: '', reference: '' };

/** The till: shirts on the left, the sale being built on the right. */
function Till() {
  const [cart, setCart] = useState<CartLine[]>([]);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [rows, setRows] = useState<PaymentRow[]>([FIRST_PAYMENT]);
  const [received, setReceived] = useState('');
  const [receipt, setReceipt] = useState<{ sale: Sale; change: number | null } | null>(null);
  const errors = useFormErrors(FIELDS);
  const [createSale, { loading }] = useMutation(CreateSaleDocument, {
    refetchQueries: [StockDocument, LowStockDocument, MyShiftDocument],
  });
  // One id per sale as it stands: retrying the same sale (say after a dropped connection) reuses it, so the
  // server returns the first sale instead of selling twice. Any change to the sale makes a new id.
  const request = useRef<{ key: string; id: string } | null>(null);

  const total = cartTotal(cart);
  const problem = saleProblem(cart, rows);

  async function complete() {
    if (problem) return;
    const input = {
      lines: cart.map((line) => ({ variantId: line.variant.id, quantity: line.quantity })),
      payments: paymentsFor(total, rows).payments,
      customerId: customer?.id ?? null,
    };
    const key = JSON.stringify(input);
    if (request.current?.key !== key) request.current = { key, id: crypto.randomUUID() };
    const clientRequestId = request.current.id;
    let sale: Sale | undefined;
    const ok = await errors.attempt(async () => {
      sale = (await createSale({ variables: { input: { ...input, clientRequestId } } })).data?.createSale;
    });
    if (ok && sale) setReceipt({ sale, change });
  }

  function startOver() {
    setCart([]);
    setCustomer(null);
    setRows([FIRST_PAYMENT]);
    setReceived('');
    setReceipt(null);
    request.current = null;
  }

  const updateRow = (index: number, change: Partial<PaymentRow>) =>
    setRows((current) => current.map((row, i) => (i === index ? { ...row, ...change } : row)));
  const hasCash = rows.some((row) => row.method === 'CASH');
  const change = changeDue(received, rows, total);

  return (
    <Grid templateColumns={{ base: '1fr', lg: 'minmax(0, 1fr) 400px' }} gap="5" alignItems="start">
      <ShirtPicker cart={cart} onAdd={(variant) => setCart((current) => addToCart(current, variant))} />

      <Card.Root borderRadius="2xl" borderWidth="0" position={{ lg: 'sticky' }} top={{ lg: '4' }}>
        <Card.Body gap="5">
          <Stack gap="3">
            <Text fontWeight="bold" fontSize="lg">
              Sale
            </Text>
            {cart.length === 0 ? (
              <Text color="fg.muted">Tap a size on the left to add a shirt.</Text>
            ) : (
              cart.map((line) => (
                <CartRow
                  key={line.variant.id}
                  line={line}
                  onQuantity={(quantity) => setCart((current) => setQuantity(current, line.variant.id, quantity))}
                />
              ))
            )}
            <Flex justifyContent="space-between" fontWeight="bold" fontSize="xl" paddingTop="2">
              <Text>Total</Text>
              <Text data-testid="sale-total">{formatMoney(total)}</Text>
            </Flex>
          </Stack>

          <Stack gap="2">
            <Text fontWeight="semibold">Customer</Text>
            <CustomerPicker value={customer} onChange={setCustomer} />
          </Stack>

          <Stack gap="4">
            <Flex justifyContent="space-between" alignItems="center">
              <Text fontWeight="semibold">Payment</Text>
              <Button size="xs" variant="ghost" onClick={() => setRows((current) => [...current, { ...FIRST_PAYMENT, method: 'MPESA' }])}>
                <Plus />
                Split payment
              </Button>
            </Flex>
            {rows.map((row, index) => (
              <Stack key={index} gap="3" padding="3" borderRadius="xl" background="bg.muted" data-testid="payment-row">
                <HStack gap="2" alignItems="flex-end">
                  <Box flex="1">
                    <SelectField
                      label={rows.length === 1 ? 'Paid by' : `Payment ${index + 1}`}
                      value={row.method}
                      options={PAYMENT_OPTIONS}
                      onChange={(method) => updateRow(index, { method })}
                    />
                  </Box>
                  {rows.length > 1 && (
                    <IconButton
                      variant="ghost"
                      size="xl"
                      aria-label={`Remove payment ${index + 1}`}
                      onClick={() => setRows((current) => current.filter((_, i) => i !== index))}
                    >
                      <Trash2 />
                    </IconButton>
                  )}
                </HStack>
                {rows.length > 1 && (
                  <MoneyField label="Amount" value={row.amount} onChange={(amount) => updateRow(index, { amount })} />
                )}
                {hasReference(row.method) && (
                  <TextField
                    label="Transaction ID (optional)"
                    name={`reference-${index}`}
                    placeholder="e.g. QK12AB34CD"
                    value={row.reference}
                    onChange={(reference) => updateRow(index, { reference })}
                  />
                )}
              </Stack>
            ))}
            {hasCash && (
              <MoneyField
                label="Cash handed over (optional)"
                value={received}
                onChange={setReceived}
                {...(change !== null ? { helper: `Change: ${formatMoney(change)}` } : {})}
              />
            )}
          </Stack>

          <ErrorAlert message={errors.formError ?? errors.fieldErrors.payments ?? errors.fieldErrors.lines ?? null} />
          <Stack gap="2">
            <Button size="xl" fontWeight="bold" disabled={problem !== null} loading={loading} onClick={() => void complete()}>
              <ShoppingCart />
              Complete sale · {formatMoney(total)}
            </Button>
            {problem && cart.length > 0 && (
              <Text fontSize="sm" color="fg.muted" textAlign="center">
                {problem}
              </Text>
            )}
          </Stack>
        </Card.Body>
      </Card.Root>

      {receipt && (
        <ViewDialog
          title={`Sale ${receipt.sale.number}`}
          description="Completed. Hand the customer their shirts."
          onClose={startOver}
          footer={<Button onClick={startOver}>New sale</Button>}
        >
          <SaleDetails sale={receipt.sale} change={receipt.change} />
        </ViewDialog>
      )}
    </Grid>
  );
}

function CartRow({ line, onQuantity }: { line: CartLine; onQuantity: (quantity: number) => void }) {
  const { variant, quantity } = line;
  return (
    <Flex justifyContent="space-between" alignItems="center" gap="3" data-testid="cart-line">
      <Stack gap="0" minWidth="0">
        <Text fontWeight="medium" truncate>
          {variant.product.name}
        </Text>
        <Text fontSize="sm" color="fg.muted">
          {variant.colour} · {variant.size} · {formatMoney(variant.product.price)}
        </Text>
      </Stack>
      <HStack gap="1" flexShrink={0}>
        <IconButton size="xs" variant="outline" aria-label={`One less ${variant.sku}`} onClick={() => onQuantity(quantity - 1)}>
          <Minus />
        </IconButton>
        <Text minWidth="6" textAlign="center" fontWeight="bold">
          {quantity}
        </Text>
        <IconButton
          size="xs"
          variant="outline"
          aria-label={`One more ${variant.sku}`}
          disabled={quantity >= variant.available}
          onClick={() => onQuantity(quantity + 1)}
        >
          <Plus />
        </IconButton>
      </HStack>
    </Flex>
  );
}

/** Every shirt on the shelf, by product and colour; a size button adds one to the sale. */
function ShirtPicker({ cart, onAdd }: { cart: readonly CartLine[]; onAdd: (variant: Variant) => void }) {
  const [search, setSearch] = useState('');
  const settled = useDebouncedValue(search.trim());
  const { data, error } = useQuery(StockDocument, {
    variables: { productId: null, search: settled || null },
    fetchPolicy: 'cache-and-network',
  });
  const inCart = new Map(cart.map((line) => [line.variant.id, line.quantity]));
  const groups = data && groupStock(data.stock);

  return (
    <Stack gap="4">
      <SearchBox label="Search shirts" placeholder="Search by colour or SKU" value={search} onChange={setSearch} />
      <ErrorAlert message={error ? readGraphQLError(error).message : null} />
      {!groups ? (
        !error && <Skeleton height="40" borderRadius="2xl" />
      ) : groups.length === 0 ? (
        <Card.Root borderRadius="2xl" borderWidth="0">
          <EmptyNotice
            icon={Warehouse}
            title={settled ? 'Nothing matches' : 'No shirts in stock'}
          />
        </Card.Root>
      ) : (
        groups.map((group) => (
          <Card.Root key={group.product.id} borderRadius="2xl" borderWidth="0" data-testid="sell-product">
            <Card.Body gap="3">
              <Flex justifyContent="space-between" gap="3">
                <Text fontWeight="bold">{group.product.name}</Text>
                <Text fontWeight="semibold" color="brand.fg">
                  {formatMoney(group.product.price)}
                </Text>
              </Flex>
              {group.colours.map((row) => (
                <Stack key={row.colour} gap="1.5">
                  <Text fontSize="sm" color="fg.muted">
                    {row.colour}
                  </Text>
                  <Wrap gap="2">
                    {SIZES.flatMap((size) => {
                      const variant = row.sizes[size];
                      if (!variant) return [];
                      const left = variant.available - (inCart.get(variant.id) ?? 0);
                      return [
                        <Button
                          key={size}
                          variant="outline"
                          size="sm"
                          disabled={left <= 0}
                          onClick={() => onAdd(variant)}
                          aria-label={`Add ${variant.sku}, ${left} left`}
                        >
                          {size}
                          <Badge size="sm" variant="subtle" colorPalette={left <= 0 ? 'red' : variant.low ? 'orange' : 'gray'}>
                            {left}
                          </Badge>
                        </Button>,
                      ];
                    })}
                  </Wrap>
                </Stack>
              ))}
            </Card.Body>
          </Card.Root>
        ))
      )}
    </Stack>
  );
}
