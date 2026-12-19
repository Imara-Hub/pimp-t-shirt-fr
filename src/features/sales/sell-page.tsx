'use client';

import { useApolloClient, useFragment, useMutation, useQuery } from '@apollo/client/react';
import { Badge, Box, Button, Card, Flex, Grid, HStack, IconButton, Skeleton, Stack, Table, Text } from '@chakra-ui/react';
import { Minus, Plus, ShoppingBag, ShoppingCart, Shirt, Trash2, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { NoWrapCell, TableView } from '@/components/data-table';
import { ViewDialog } from '@/components/dialog-shell';
import { ErrorAlert } from '@/components/error-alert';
import { PageHeader } from '@/components/page-header';
import type { Customer } from '@/features/customers/customer-dialogs';
import { MyShiftDocument } from '@/features/shifts/documents';
import { LowStockDocument, StockDocument, VariantFieldsFragment } from '@/features/stock/documents';
import type { Variant } from '@/features/stock/stock';
import { useFormErrors } from '@/lib/forms/use-form-errors';
import { readGraphQLError } from '@/lib/graphql/errors';
import { useT } from '@/lib/i18n/i18n';
import { formatMoney } from '@/lib/money';
import { CASH_ROW, type PaymentRow } from '@/lib/payments';
import { useRequestId } from '@/lib/use-request-id';
import {
  addToCart,
  cartTotal,
  cashDue,
  changeDue,
  paymentsFor,
  saleProblem,
  setQuantity,
  type CartLine,
  type Sale,
} from './cart';
import { AddShirtDialog } from './add-shirt-dialog';
import { CashReceived, PaymentChoice } from './checkout';
import { CustomerPicker } from './customer-picker';
import { CreateSaleDocument } from './documents';
import { SaleDetails } from './sale-parts';
import { Tip } from '@/components/tip';

export function SellPage() {
  const t = useT();
  return (
    <>
      <PageHeader title={t('sell.title')} description={t('sell.description')} />
      <Till />
    </>
  );
}

const FIELDS = ['lines', 'payments'] as const;

/** The till: the sale being built on the left, payment on the right. Shirts are added through a dialog. */
function Till() {
  const t = useT();
  const [cart, setCart] = useState<CartLine[]>([]);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [pickingCustomer, setPickingCustomer] = useState(false);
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
  const cash = cashDue(rows, total);
  const change = changeDue(received, rows, total);
  const items = cart.reduce((sum, line) => sum + line.quantity, 0);
  const itemsLabel = items === 1 ? t('sell.oneItem') : t('sell.items', { count: items });
  const onShelf = stockData?.stock.reduce((sum, variant) => sum + Math.max(variant.available, 0), 0);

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
    setPickingCustomer(false);
    setRows([CASH_ROW]);
    setReceived('');
    setReceipt(null);
    requestId.reset();
  }

  const addButton = stockData ? (
    <Button size="xl" variant={cart.length === 0 ? 'solid' : 'outline'} fontWeight="bold" onClick={() => setAdding(true)}>
      <Shirt />
      {t('sell.addShirt')}
    </Button>
  ) : (
    !stockError && <Skeleton height="12" borderRadius="xl" />
  );

  return (
    <Grid templateColumns={{ base: '1fr', lg: 'minmax(0, 1fr) 420px' }} gap="5" alignItems="start">
      <Card.Root borderRadius="xl" borderColor="border.muted" boxShadow="xs">
        <Card.Body gap="4">
          <Flex justifyContent="space-between" alignItems="center" gap="3" minHeight="8">
            <HStack gap="2">
              <Text fontWeight="bold" fontSize="lg">
                {t('sell.sale')}
              </Text>
              {items > 0 && (
                <Badge variant="subtle" borderRadius="full">
                  {itemsLabel}
                </Badge>
              )}
            </HStack>
            {cart.length > 0 && (
              <Button variant="ghost" size="sm" colorPalette="red" onClick={() => setCart([])}>
                <Trash2 />
                {t('sell.clear')}
              </Button>
            )}
          </Flex>
          <ErrorAlert message={stockError ? readGraphQLError(stockError).message : null} />
          {cart.length === 0 ? (
            <Stack gap="4" alignItems="center" textAlign="center" paddingY="10" borderRadius="xl" borderWidth="2px" borderStyle="dashed" borderColor="border.muted">
              <Flex boxSize="16" alignItems="center" justifyContent="center" borderRadius="full" background="brand.subtle" color="brand.solid">
                <ShoppingBag size={28} />
              </Flex>
              <Stack gap="1">
                <Text fontWeight="bold" fontSize="lg">
                  {t('sell.emptyTitle')}
                </Text>
                <Text color="fg.muted">{t('sell.emptyHint')}</Text>
                {onShelf !== undefined && (
                  <Text fontSize="sm" color="fg.subtle" data-testid="on-shelf">
                    {t('sell.onShelf', { shirts: onShelf })}
                  </Text>
                )}
              </Stack>
              <Box width={{ base: 'full', sm: '64' }} display="grid">
                {addButton}
              </Box>
            </Stack>
          ) : (
            <>
              <TableView columns={[{ label: t('col.shirt') }, { label: t('col.howMany'), numeric: true }, { label: t('col.amount'), numeric: true }, { label: '' }]}>
                {cart.map((line) => (
                  <CartRow
                    key={line.variant.id}
                    line={line}
                    onQuantity={(variant, quantity) => setCart((current) => setQuantity(current, variant, quantity))}
                  />
                ))}
              </TableView>
              {addButton}
            </>
          )}
          <Flex justifyContent="space-between" alignItems="baseline" paddingTop="4" borderTopWidth="1px" borderColor="border.muted">
            <Text fontWeight="bold" fontSize="lg">
              {t('sell.total')}
            </Text>
            <Text fontWeight="black" fontSize="3xl" data-testid="sale-total">
              {formatMoney(total)}
            </Text>
          </Flex>
        </Card.Body>
      </Card.Root>

      <Card.Root borderRadius="xl" borderColor="border.muted" boxShadow="xs" position={{ lg: 'sticky' }} top={{ lg: '20' }}>
        <Card.Body gap="5">
          <Stack gap="0" padding="4" borderRadius="xl" background="brand.solid" color="white">
            <Text fontSize="sm" opacity={0.85}>
              {t('sell.toPay')}
            </Text>
            <Text fontWeight="black" fontSize="3xl" lineHeight="1.2">
              {formatMoney(total)}
            </Text>
            {items > 0 && (
              <Text fontSize="sm" opacity={0.85} data-testid="to-pay-detail">
                {[itemsLabel, customer?.name ?? t('dash.walkIn')].join(' · ')}
              </Text>
            )}
          </Stack>

          <PaymentChoice rows={rows} onChange={setRows} />
          {cash !== null && <CashReceived due={cash} received={received} onChange={setReceived} />}

          {customer || pickingCustomer ? (
            <Stack gap="2">
              <Text fontWeight="semibold">{t('sell.customer')}</Text>
              <CustomerPicker value={customer} onChange={setCustomer} />
            </Stack>
          ) : (
            <Button variant="ghost" size="sm" alignSelf="flex-start" onClick={() => setPickingCustomer(true)}>
              <UserPlus />
              {t('sell.addCustomer')}
            </Button>
          )}

          <ErrorAlert message={errors.formError ?? errors.fieldErrors.payments ?? errors.fieldErrors.lines ?? null} />
          <Stack gap="2">
            <Button size="xl" height="14" fontWeight="bold" disabled={problem !== null} loading={loading} onClick={() => void complete()}>
              <ShoppingCart />
              {t('sell.complete', { amount: formatMoney(total) })}
            </Button>
            {problem && cart.length > 0 && (
              <Text fontSize="sm" color="fg.muted" textAlign="center">
                {t(problem.key, problem.amount === undefined ? undefined : { amount: formatMoney(problem.amount) })}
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
          title={t('sell.receiptTitle', { number: receipt.sale.number })}
          description={t('sell.receiptHint')}
          onClose={startOver}
          footer={<Button onClick={startOver}>{t('sell.newSale')}</Button>}
        >
          <SaleDetails sale={receipt.sale} change={receipt.change} />
        </ViewDialog>
      )}
    </Grid>
  );
}

function CartRow({ line, onQuantity }: { line: CartLine; onQuantity: (variant: Variant, quantity: number) => void }) {
  const t = useT();
  const { quantity } = line;
  // The shirt as it is now in the cache, so sales at other tills (seen when the list refreshes) count.
  const live = useFragment({ fragment: VariantFieldsFragment, from: { __typename: 'Variant', id: line.variant.id } });
  const variant = live.complete ? live.data : line.variant;
  const more = variant.available - quantity;
  return (
    <Table.Row data-testid="cart-line">
      <Table.Cell>
        <Stack gap="0.5" minWidth="0">
          <HStack gap="2" flexWrap="wrap">
            <Text fontWeight="semibold">{variant.product.name}</Text>
            <Badge variant="outline" size="sm" fontFamily="mono">
              {variant.sku}
            </Badge>
          </HStack>
          <Text fontSize="sm" color="fg.muted">
            {t('sell.lineDetail', { colour: variant.colour, size: variant.size, price: formatMoney(variant.product.price) })}
          </Text>
          {more < 0 ? (
            <Text fontSize="sm" color="red.fg">
              {variant.available === 0 ? t('sell.noneLeft') : t('sell.onlyLeft', { count: variant.available })}
            </Text>
          ) : (
            <Text fontSize="xs" color={more === 0 ? 'orange.fg' : 'fg.subtle'}>
              {more === 0 ? t('sell.lastOnes') : t('sell.moreOnShelf', { count: more })}
            </Text>
          )}
        </Stack>
      </Table.Cell>
      <Table.Cell textAlign="end">
        <HStack gap="1" justifyContent="flex-end">
          <Tip label={t('sell.oneLess', { sku: variant.sku })}>
            <IconButton size="sm" variant="outline" aria-label={t('sell.oneLess', { sku: variant.sku })} onClick={() => onQuantity(variant, quantity - 1)}>
              <Minus />
            </IconButton>
          </Tip>
          <Text minWidth="7" textAlign="center" fontWeight="bold">
            {quantity}
          </Text>
          <Tip label={t('sell.oneMore', { sku: variant.sku })}>
            <IconButton
              size="sm"
              variant="outline"
              aria-label={t('sell.oneMore', { sku: variant.sku })}
              disabled={quantity >= variant.available}
              onClick={() => onQuantity(variant, quantity + 1)}
            >
              <Plus />
            </IconButton>
          </Tip>
        </HStack>
      </Table.Cell>
      <NoWrapCell textAlign="end" fontWeight="bold">
        {formatMoney(variant.product.price * quantity)}
      </NoWrapCell>
      <Table.Cell textAlign="end" width="1">
        <Tip label={t('sell.remove', { sku: variant.sku })}>
          <IconButton size="sm" variant="ghost" colorPalette="red" aria-label={t('sell.remove', { sku: variant.sku })} onClick={() => onQuantity(variant, 0)}>
            <Trash2 />
          </IconButton>
        </Tip>
      </Table.Cell>
    </Table.Row>
  );
}
