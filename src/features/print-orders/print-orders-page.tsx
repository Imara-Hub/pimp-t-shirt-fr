'use client';

import { useQuery } from '@apollo/client/react';
import { Button, Card, Flex, HStack, Stack, Text } from '@chakra-ui/react';
import { Plus, Printer } from 'lucide-react';
import NextLink from 'next/link';
import { useState } from 'react';
import { CursorPages, PageItems, type PageSlot } from '@/components/cursor-pages';
import { EmptyNotice } from '@/components/empty-notice';
import { FilterSelect } from '@/components/filter-select';
import { LabeledSwitch } from '@/components/labeled-switch';
import { ListRow } from '@/components/list-row';
import { PageHeader } from '@/components/page-header';
import { MeDocument } from '@/features/auth/documents';
import type { PrintOrderFilter } from '@/gql/graphql';
import { isManager } from '@/lib/access';
import { formatMoney } from '@/lib/money';
import { formatDate } from '@/lib/time';
import { PrintOrdersDocument } from './documents';
import type { PrintOrder } from './print-order';
import { PrintOrderBadges, PrintOrderDialog } from './print-order-parts';

const PAGE_SIZE = 50;

type View = 'OPEN' | 'READY' | 'UNCOLLECTED' | 'COLLECTED' | 'CANCELLED';

const VIEW_OPTIONS = [
  { value: 'OPEN', label: 'Open' },
  { value: 'READY', label: 'Ready to collect' },
  { value: 'UNCOLLECTED', label: 'Uncollected (14+ days)' },
  { value: 'COLLECTED', label: 'Collected' },
  { value: 'CANCELLED', label: 'Cancelled' },
] as const satisfies readonly { value: View; label: string }[];

/** What each choice asks the server for; "" is every order. */
const VIEW_FILTERS: Record<View | '', PrintOrderFilter> = {
  '': {},
  OPEN: { status: 'OPEN' },
  READY: { status: 'OPEN', stage: 'READY' },
  UNCOLLECTED: { uncollectedOnly: true },
  COLLECTED: { status: 'COLLECTED' },
  CANCELLED: { status: 'CANCELLED' },
};

interface Filter {
  view: View | '';
  unpaidOnly: boolean;
}

export function PrintOrdersPage() {
  const role = useQuery(MeDocument).data?.me.role;
  const [filter, setFilter] = useState<Filter>({ view: 'OPEN', unpaidOnly: false });
  const [open, setOpen] = useState<PrintOrder | null>(null);

  return (
    <>
      <PageHeader
        title="Print orders"
        description="Shirts printed with a customer's design: deposit now, the rest when they collect."
        action={
          <Button asChild fontWeight="bold">
            <NextLink href="/print-orders/new">
              <Plus />
              New order
            </NextLink>
          </Button>
        }
      />
      <Flex gap="4" marginBottom="4" alignItems="center" flexWrap="wrap">
        <FilterSelect
          label="Show"
          allLabel="All orders"
          value={filter.view}
          options={VIEW_OPTIONS}
          onChange={(view) => setFilter((current) => ({ ...current, view }))}
        />
        <LabeledSwitch
          label="With a balance only"
          checked={filter.unpaidOnly}
          onChange={(unpaidOnly) => setFilter((current) => ({ ...current, unpaidOnly }))}
        />
      </Flex>
      <Card.Root borderRadius="2xl" borderWidth="0">
        <Stack gap="0">
          <CursorPages
            key={JSON.stringify(filter)}
            renderPage={(slot) => <OrdersChunk filter={filter} slot={slot} onOpen={setOpen} />}
          />
        </Stack>
      </Card.Root>
      {open && (
        <PrintOrderDialog order={open} canCancel={role !== undefined && isManager(role)} onClose={() => setOpen(null)} />
      )}
    </>
  );
}

function OrdersChunk({ filter, slot, onOpen }: { filter: Filter; slot: PageSlot; onOpen: (order: PrintOrder) => void }) {
  const { data, error } = useQuery(PrintOrdersDocument, {
    variables: {
      filter: { ...VIEW_FILTERS[filter.view], unpaidOnly: filter.unpaidOnly || null },
      first: PAGE_SIZE,
      after: slot.after,
    },
    fetchPolicy: 'network-only',
  });
  return (
    <PageItems
      page={data?.printOrders}
      error={error}
      slot={slot}
      empty={<EmptyNotice icon={Printer} title="No print orders here" description="New orders show up here once taken." />}
      renderItem={(order) => <OrderRow order={order} onOpen={() => onOpen(order)} />}
    />
  );
}

function OrderRow({ order, onOpen }: { order: PrintOrder; onOpen: () => void }) {
  return (
    <ListRow
      as="button"
      data-testid="print-order-row"
      width="full"
      textAlign="start"
      cursor="pointer"
      _hover={{ background: 'bg.muted' }}
      onClick={onOpen}
      aria-label={`Open ${order.number}`}
    >
      <Flex justifyContent="space-between" gap="3" alignItems="center">
        <Stack gap="0.5" minWidth="0">
          <HStack gap="2">
            <Text fontWeight="semibold">{order.number}</Text>
            <PrintOrderBadges order={order} />
          </HStack>
          <Text fontSize="sm" color="fg.muted" truncate>
            {order.customer.name} · {order.shirtCount} {order.shirtCount === 1 ? 'shirt' : 'shirts'} · Due{' '}
            {formatDate(order.dueDate)}
          </Text>
        </Stack>
        <Stack gap="0" alignItems="flex-end" flexShrink={0}>
          <Text fontWeight="bold">{formatMoney(order.total)}</Text>
          {order.status === 'OPEN' && (
            <Text fontSize="sm" color={order.balance > 0 ? 'orange.fg' : 'green.fg'}>
              {order.balance > 0 ? `${formatMoney(order.balance)} to pay` : 'Paid'}
            </Text>
          )}
        </Stack>
      </Flex>
    </ListRow>
  );
}
