'use client';

import { useQuery } from '@apollo/client/react';
import { Box, Card, Flex, HStack, Stack, Text } from '@chakra-ui/react';
import { Receipt } from 'lucide-react';
import { useState } from 'react';
import { CursorPages, LoadMore, PagePending, type PageSlot } from '@/components/cursor-pages';
import { EmptyNotice } from '@/components/empty-notice';
import { FilterSelect } from '@/components/filter-select';
import { ListRow } from '@/components/list-row';
import { PageHeader } from '@/components/page-header';
import { MeDocument } from '@/features/auth/documents';
import type { SaleStatus } from '@/gql/graphql';
import { isManager } from '@/lib/access';
import { formatMoney } from '@/lib/money';
import { formatTime } from '@/lib/time';
import type { Sale } from './cart';
import { SalesDocument } from './documents';
import { SaleDialog, SaleStatusBadge } from './sale-parts';

const PAGE_SIZE = 50;

const STATUS_OPTIONS = [
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'REFUNDED', label: 'Refunded' },
] as const satisfies readonly { value: SaleStatus; label: string }[];

export function SalesPage() {
  const role = useQuery(MeDocument).data?.me.role;
  const manages = role !== undefined && isManager(role);
  const [status, setStatus] = useState<SaleStatus | ''>('');
  const [open, setOpen] = useState<Sale | null>(null);

  return (
    <>
      <PageHeader
        title="Sales"
        description={manages ? 'Every sale at the till, newest first.' : 'Your sales, newest first.'}
      />
      <Box marginBottom="4">
        <FilterSelect label="Status" allLabel="All sales" value={status} options={STATUS_OPTIONS} onChange={setStatus} />
      </Box>
      <Card.Root borderRadius="2xl" borderWidth="0">
        <Stack gap="0">
          <CursorPages key={status} renderPage={(slot) => <SalesChunk status={status} slot={slot} onOpen={setOpen} />} />
        </Stack>
      </Card.Root>
      {open && <SaleDialog sale={open} canRefund={manages} onClose={() => setOpen(null)} />}
    </>
  );
}

function SalesChunk({ status, slot, onOpen }: { status: SaleStatus | ''; slot: PageSlot; onOpen: (sale: Sale) => void }) {
  const { data, error } = useQuery(SalesDocument, {
    variables: { filter: { status: status || null }, first: PAGE_SIZE, after: slot.after },
    fetchPolicy: 'network-only',
  });
  if (!data) return <PagePending error={error} />;
  const { items, nextCursor } = data.sales;
  if (items.length === 0 && slot.after === null) {
    return (
      <EmptyNotice
        icon={Receipt}
        title='No sales yet'
      />
    );
  }
  return (
    <>
      {items.map((sale) => (
        <SaleRow key={sale.id} sale={sale} onOpen={() => onOpen(sale)} />
      ))}
      <LoadMore slot={slot} nextCursor={nextCursor} />
    </>
  );
}

function SaleRow({ sale, onOpen }: { sale: Sale; onOpen: () => void }) {
  const items = sale.lines.reduce((sum, line) => sum + line.quantity, 0);
  return (
    <ListRow
      as="button"
      data-testid="sale-row"
      width="full"
      textAlign="start"
      cursor="pointer"
      _hover={{ background: 'bg.muted' }}
      onClick={onOpen}
      aria-label={`Open ${sale.number}`}
    >
      <Flex justifyContent="space-between" gap="3" alignItems="center">
        <Stack gap="0.5" minWidth="0">
          <HStack gap="2">
            <Text fontWeight="semibold">{sale.number}</Text>
            <SaleStatusBadge sale={sale} />
          </HStack>
          <Text fontSize="sm" color="fg.muted" truncate>
            {formatTime(sale.createdAt)} · {sale.cashierName} · {items} {items === 1 ? 'shirt' : 'shirts'}
            {sale.customer && ` · ${sale.customer.name}`}
          </Text>
        </Stack>
        <Text fontWeight="bold" flexShrink={0} textDecoration={sale.status === 'REFUNDED' ? 'line-through' : undefined}>
          {formatMoney(sale.total)}
        </Text>
      </Flex>
    </ListRow>
  );
}
