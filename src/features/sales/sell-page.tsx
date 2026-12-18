'use client';

import { useApolloClient, useFragment, useMutation, useQuery } from '@apollo/client/react';
import { Button, Card, Flex, Grid, HStack, IconButton, Skeleton, Stack, Text } from '@chakra-ui/react';
import { Minus, Plus, ShoppingCart, Shirt, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ViewDialog } from '@/components/dialog-shell';
import { ErrorAlert } from '@/components/error-alert';
import { MoneyField } from '@/components/form/fields';
import { PaymentRows } from '@/components/payment-rows';
import { PageHeader } from '@/components/page-header';
import type { Customer } from '@/features/customers/customer-dialogs';
import { MyShiftDocument } from '@/features/shifts/documents';
import { WithOpenShift } from '@/features/shifts/shift-parts';
import { LowStockDocument, StockDocument, VariantFieldsFragment } from '@/features/stock/documents';
import type { Variant } from '@/features/stock/stock';
import { useFormErrors } from '@/lib/forms/use-form-errors';
import { readGraphQLError } from '@/lib/graphql/errors';
import { formatMoney } from '@/lib/money';
import { CASH_ROW, type PaymentRow } from '@/lib/payments';
import { useRequestId } from '@/lib/use-request-id';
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
import { AddShirtDialog } from './add-shirt-dialog';
import { CustomerPicker } from './customer-picker';
import { CreateSaleDocument } from './documents';
import { SaleDetails } from './sale-parts';

export function SellPage() {
  return (
    <>
      <PageHeader title="Sell" description="Add the shirts, take payment, and complete the sale." />
      <WithOpenShift>{() => <Till />}</WithOpenShift>
    </>
  );
}

const FIELDS = ['lines', 'payments'] as const;

/** The till: the sale being built on the left, payment on the right. Shirts are added through a dialog. */
function Till() {
  const [cart, setCart] = useState<CartLine[]>([]);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [rows, setRows] = useState<PaymentRow[]>([CASH_ROW]);
  const [received, setReceived] = useState('');
  const [receipt, setReceipt] = useState<{ sale: Sale; change: number | null } | null>(null);
  const [adding, setAdding] = useState(false);
  const errors = useFormErrors(FIELDS);
  const [createSale, { loading }] = useMutation(CreateSaleDocument, {
    refetchQueries: [StockDocument, LowStockDocument, MyShiftDocument],
  });
  const client = useApolloClient();
  const requestId = useRequestId();
  const { data: stockData, error: stockError } = useQuery(StockDocument, {
    variables: { productId: null, search: null },
    fetchPolicy: 'cache-and-network',
    // Other tills sell too: keep the "left" counts close to the shelf.
    pollInterval: 30_000,
  });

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
      <Card.Root borderRadius="2xl" borderWidth="0">
        <Card.Body gap="4">
          <Flex justifyContent="space-between" alignItems="center" gap="3">
            <Text fontWeight="bold" fontSize="lg">
              Sale
            </Text>
            {cart.length > 0 && (
              <Button variant="ghost" size="sm" colorPalette="red" onClick={() => setCart([])}>
                <Trash2 />
                Clear sale
              </Button>
            )}
          </Flex>
          <ErrorAlert message={stockError ? readGraphQLError(stockError).message : null} />
          {cart.length === 0 ? (
            <Text color="fg.muted">No shirts yet. Tap Add shirt to choose one.</Text>
          ) : (
            <Stack gap="3">
              {cart.map((line) => (
                <CartRow
                  key={line.variant.id}
                  line={line}
                  onQuantity={(variant, quantity) => setCart((current) => setQuantity(current, variant, quantity))}
                />
              ))}
            </Stack>
          )}
          {stockData ? (
            <Button size="xl" variant={cart.length === 0 ? 'solid' : 'outline'} fontWeight="bold" onClick={() => setAdding(true)}>
              <Shirt />
              Add shirt
            </Button>
          ) : (
            !stockError && <Skeleton height="12" borderRadius="xl" />
          )}
          <Flex justifyContent="space-between" fontWeight="bold" fontSize="2xl" paddingTop="3" borderTopWidth="1px">
            <Text>Total</Text>
            <Text data-testid="sale-total">{formatMoney(total)}</Text>
          </Flex>
        </Card.Body>
      </Card.Root>

      <Card.Root borderRadius="2xl" borderWidth="0" position={{ lg: 'sticky' }} top={{ lg: '4' }}>
        <Card.Body gap="5">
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

      {adding && stockData && (
        <AddShirtDialog
          stock={stockData.stock}
          cart={cart}
          onAdd={(variant, quantity) => setCart((current) => addToCart(current, variant, quantity))}
          onClose={() => setAdding(false)}
        />
      )}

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
    <Flex justifyContent="space-between" alignItems="center" gap="3" flexWrap="wrap" data-testid="cart-line">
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
        <IconButton size="sm" variant="outline" aria-label={`One less ${variant.sku}`} onClick={() => onQuantity(variant, quantity - 1)}>
          <Minus />
        </IconButton>
        <Text minWidth="6" textAlign="center" fontWeight="bold">
          {quantity}
        </Text>
        <IconButton
          size="sm"
          variant="outline"
          aria-label={`One more ${variant.sku}`}
          disabled={quantity >= variant.available}
          onClick={() => onQuantity(variant, quantity + 1)}
        >
          <Plus />
        </IconButton>
        <Text minWidth="24" textAlign="right" fontWeight="semibold">
          {formatMoney(variant.product.price * quantity)}
        </Text>
        <IconButton size="sm" variant="ghost" colorPalette="red" aria-label={`Remove ${variant.sku}`} onClick={() => onQuantity(variant, 0)}>
          <Trash2 />
        </IconButton>
      </HStack>
    </Flex>
  );
}
