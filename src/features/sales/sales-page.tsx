'use client';

import { useQuery } from '@apollo/client/react';
import { Box, Card, Flex, HStack, Stack, Text } from '@chakra-ui/react';
import { Receipt } from 'lucide-react';
import { useState } from 'react';
import { CursorPages, PageItems, type PageSlot } from '@/components/cursor-pages';
import { EmptyNotice } from '@/components/empty-notice';
import { FilterSelect } from '@/components/filter-select';
import { ListRow } from '@/components/list-row';
import { PageHeader } from '@/components/page-header';
import { MeDocument } from '@/features/auth/documents';
import type { SaleFilter, SaleStatus } from '@/gql/graphql';
import { isManager } from '@/lib/access';
import { formatMoney } from '@/lib/money';
import { useDates, useT } from '@/lib/i18n/i18n';
import type { Sale } from './cart';
import { SalesDocument } from './documents';
import { SaleDialog, SaleStatusBadge } from './sale-parts';

const PAGE_SIZE = 50;

const STATUSES = ['COMPLETED', 'REFUNDED'] as const satisfies readonly SaleStatus[];

export function SalesPage() {
  const role = useQuery(MeDocument).data?.me.role;
  const manages = role !== undefined && isManager(role);
  const [status, setStatus] = useState<SaleStatus | ''>('');
  const [open, setOpen] = useState<Sale | null>(null);
  const t = useT();

  return (
    <>
      <PageHeader
        title={t('nav.sales')}
        description={manages ? t('sales.allDescription') : t('sales.ownDescription')}
      />
      <Box marginBottom="4">
        <FilterSelect
          label={t('common.status')}
          allLabel={t('sales.all')}
          value={status}
          options={STATUSES.map((value) => ({ value, label: t(`sales.${value}`) }))}
          onChange={setStatus}
        />
      </Box>
      <Card.Root borderRadius="2xl" borderWidth="0">
        <Stack gap="0">
          <CursorPages
            key={status}
            renderPage={(slot) => <SalesChunk filter={{ status: status || null }} slot={slot} onOpen={setOpen} />}
          />
        </Stack>
      </Card.Root>
      {open && <SaleDialog sale={open} canRefund={manages} onClose={() => setOpen(null)} />}
    </>
  );
}

/** One page of sales matching `filter`, used here and for one person's sales on the Staff page. */
export function SalesChunk({ filter, slot, onOpen }: { filter: SaleFilter; slot: PageSlot; onOpen: (sale: Sale) => void }) {
  const { data, error } = useQuery(SalesDocument, {
    variables: { filter, first: PAGE_SIZE, after: slot.after },
    fetchPolicy: 'network-only',
  });
  const t = useT();
  return (
    <PageItems
      page={data?.sales}
      error={error}
      slot={slot}
      empty={<EmptyNotice icon={Receipt} title={t('sales.empty')} />}
      renderItem={(sale) => <SaleRow sale={sale} onOpen={() => onOpen(sale)} />}
    />
  );
}

function SaleRow({ sale, onOpen }: { sale: Sale; onOpen: () => void }) {
  const items = sale.lines.reduce((sum, line) => sum + line.quantity, 0);
  const t = useT();
  const dates = useDates();
  return (
    <ListRow
      as="button"
      data-testid="sale-row"
      width="full"
      textAlign="start"
      cursor="pointer"
      _hover={{ background: 'bg.muted' }}
      onClick={onOpen}
      aria-label={t('common.openNumber', { number: sale.number })}
    >
      <Flex justifyContent="space-between" gap="3" alignItems="center">
        <Stack gap="0.5" minWidth="0">
          <HStack gap="2">
            <Text fontWeight="semibold">{sale.number}</Text>
            <SaleStatusBadge sale={sale} />
          </HStack>
          <Text fontSize="sm" color="fg.muted" truncate>
            {dates.time(sale.createdAt)} · {sale.cashierName} · {t(items === 1 ? 'common.shirtOne' : 'common.shirtMany', { count: items })}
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
