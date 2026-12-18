'use client';

import { useQuery } from '@apollo/client/react';
import { Box, Table, Text } from '@chakra-ui/react';
import { Receipt } from 'lucide-react';
import { useState } from 'react';
import { CursorPages, PageItems, type PageSlot } from '@/components/cursor-pages';
import { ClickableRow, DataTable, NoWrapCell, OpenButton, type Column } from '@/components/data-table';
import { EmptyNotice } from '@/components/empty-notice';
import { FilterSelect } from '@/components/filter-select';
import { PageHeader } from '@/components/page-header';
import { MeDocument } from '@/features/auth/documents';
import type { SaleFilter, SaleStatus } from '@/gql/graphql';
import { isManager } from '@/lib/access';
import { formatMoney } from '@/lib/money';
import { useDates, useT, type Translate } from '@/lib/i18n/i18n';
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
      <DataTable columns={saleColumns(t)}>
        <CursorPages
          key={status}
          renderPage={(slot) => <SalesChunk filter={{ status: status || null }} slot={slot} onOpen={setOpen} />}
        />
      </DataTable>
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

/** The columns SalesChunk fills, here and on the Staff page. */
export function saleColumns(t: Translate): Column[] {
  return [
    { label: t('col.number') },
    { label: t('col.time') },
    { label: t('col.cashier') },
    { label: t('col.customer') },
    { label: t('col.shirts'), numeric: true },
    { label: t('col.paidBy') },
    { label: t('common.total'), numeric: true },
    { label: t('common.status') },
  ];
}

function SaleRow({ sale, onOpen }: { sale: Sale; onOpen: () => void }) {
  const items = sale.lines.reduce((sum, line) => sum + line.quantity, 0);
  const methods = [...new Set(sale.payments.map((payment) => payment.method))];
  const t = useT();
  const dates = useDates();
  return (
    <ClickableRow data-testid="sale-row" onOpen={onOpen}>
      <Table.Cell>
        <OpenButton label={t('common.openNumber', { number: sale.number })}>{sale.number}</OpenButton>
      </Table.Cell>
      <NoWrapCell>{dates.time(sale.createdAt)}</NoWrapCell>
      <Table.Cell>{sale.cashierName}</Table.Cell>
      <Table.Cell color={sale.customer ? undefined : 'fg.subtle'}>{sale.customer?.name ?? '—'}</Table.Cell>
      <NoWrapCell textAlign="end">{items}</NoWrapCell>
      <Table.Cell>{methods.map((method) => t(`payment.${method}`)).join(', ')}</Table.Cell>
      <NoWrapCell textAlign="end">
        <Text as="span" fontWeight="bold" textDecoration={sale.status === 'REFUNDED' ? 'line-through' : undefined}>
          {formatMoney(sale.total)}
        </Text>
      </NoWrapCell>
      <Table.Cell>
        <SaleStatusBadge sale={sale} />
      </Table.Cell>
    </ClickableRow>
  );
}
