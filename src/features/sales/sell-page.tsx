'use client';

import { useApolloClient, useFragment, useMutation, useQuery } from '@apollo/client/react';
import {
  Badge,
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
import { Minus, Plus, ShoppingCart, Warehouse } from 'lucide-react';
import { useState } from 'react';
import { ViewDialog } from '@/components/dialog-shell';
import { EmptyNotice } from '@/components/empty-notice';
import { ErrorAlert } from '@/components/error-alert';
import { MoneyField } from '@/components/form/fields';
import { PaymentRows } from '@/components/payment-rows';
import { PageHeader } from '@/components/page-header';
import { SearchBox } from '@/components/search-box';
import type { Customer } from '@/features/customers/customer-dialogs';
import { MyShiftDocument } from '@/features/shifts/documents';
import { WithOpenShift } from '@/features/shifts/shift-parts';
import { LowStockDocument, StockDocument, VariantFieldsFragment } from '@/features/stock/documents';
import { groupStock, type Variant } from '@/features/stock/stock';
import { useFormErrors } from '@/lib/forms/use-form-errors';
import { readGraphQLError } from '@/lib/graphql/errors';
import { formatMoney } from '@/lib/money';
import { CASH_ROW, type PaymentRow } from '@/lib/payments';
import { useDebouncedValue } from '@/lib/use-debounced-value';
import { useRequestId } from '@/lib/use-request-id';
import { SIZES } from '@/lib/validation/catalogue';
import {
  addToCart,
  cartTotal,
  changeDue,
  paymentsFor,
  saleProblem,
  setQuantity,
  type CartLine,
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

/** The till: shirts on the left, the sale being built on the right. */
function Till() {
  const [cart, setCart] = useState<CartLine[]>([]);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [rows, setRows] = useState<PaymentRow[]>([CASH_ROW]);
  const [received, setReceived] = useState('');
  const [receipt, setReceipt] = useState<{ sale: Sale; change: number | null } | null>(null);
  const errors = useFormErrors(FIELDS);
  const [createSale, { loading }] = useMutation(CreateSaleDocument, {
    refetchQueries: [StockDocument, LowStockDocument, MyShiftDocument],
  });
  const client = useApolloClient();
  const requestId = useRequestId();

  const total = cartTotal(cart);
  const problem = saleProblem(cart, rows);

  async function complete() {
    if (problem) return;
    const input = {
      lines: cart.map((line) => ({ variantId: line.variant.id, quantity: line.quantity })),
      payments: paymentsFor(total, rows).payments,
      customerId: customer?.id ?? null,
    };
    const clientRequestId = requestId.for(input);
    let sale: Sale | undefined;
    const ok = await errors.attempt(async () => {
      sale = (await createSale({ variables: { input: { ...input, clientRequestId } } })).data?.createSale;
    });
    if (ok && sale) setReceipt({ sale, change });
    // Most often another till sold the last ones: show the counts as they are now.
    else await client.refetchQueries({ include: [StockDocument] });
  }

  function startOver() {
    setCart([]);
    setCustomer(null);
    setRows([CASH_ROW]);
    setReceived('');
    setReceipt(null);
    requestId.reset();
  }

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
                  onQuantity={(variant, quantity) => setCart((current) => setQuantity(current, variant, quantity))}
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
            <PaymentRows rows={rows} onChange={setRows} singlePaysAll />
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

function CartRow({ line, onQuantity }: { line: CartLine; onQuantity: (variant: Variant, quantity: number) => void }) {
  const { quantity } = line;
  // The shirt as it is now in the cache, so sales at other tills (seen when the list refreshes) count.
  const live = useFragment({ fragment: VariantFieldsFragment, from: { __typename: 'Variant', id: line.variant.id } });
  const variant = live.complete ? live.data : line.variant;
  return (
    <Flex justifyContent="space-between" alignItems="center" gap="3" data-testid="cart-line">
      <Stack gap="0" minWidth="0">
        <Text fontWeight="medium" truncate>
          {variant.product.name}
        </Text>
        <Text fontSize="sm" color="fg.muted">
          {variant.colour} · {variant.size} · {formatMoney(variant.product.price)}
        </Text>
        {quantity > variant.available && (
          <Text fontSize="sm" color="red.fg">
            {variant.available === 0 ? 'None left now' : `Only ${variant.available} left now`}
          </Text>
        )}
      </Stack>
      <HStack gap="1" flexShrink={0}>
        <IconButton size="xs" variant="outline" aria-label={`One less ${variant.sku}`} onClick={() => onQuantity(variant, quantity - 1)}>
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
          onClick={() => onQuantity(variant, quantity + 1)}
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
    // Other tills sell too: keep the "left" counts close to the shelf.
    pollInterval: 30_000,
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
                      // Never below 0: the cart can hold more than are left once another till has sold some.
                      const left = Math.max(0, variant.available - (inCart.get(variant.id) ?? 0));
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
