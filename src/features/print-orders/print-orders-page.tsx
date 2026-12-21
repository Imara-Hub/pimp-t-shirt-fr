'use client';

import { useQuery } from '@apollo/client/react';
import { Button, Table, Text } from '@chakra-ui/react';
import { Clock, PackageCheck, Plus, Printer, ReceiptText } from 'lucide-react';
import NextLink from 'next/link';
import { useState } from 'react';
import { ClickableRow, DataTable, NoWrapCell, OpenButton } from '@/components/data-table';
import { EmptyNotice } from '@/components/empty-notice';
import { PageRows, PagingBar, usePaging } from '@/components/paging';
import { FilterSelect } from '@/components/filter-select';
import { LabeledSwitch } from '@/components/labeled-switch';
import { StatRow } from '@/components/stat-row';
import { StatTile } from '@/components/stat-tile';
import { PageHeader } from '@/components/page-header';
import { MeDocument } from '@/features/auth/documents';
import type { PrintOrderFilter, PrintOrderSummaryQuery } from '@/gql/graphql';
import { canOpen, isManager, takesPayment } from '@/lib/access';
import { formatMoney } from '@/lib/money';
import { useDates, useT } from '@/lib/i18n/i18n';
import { PrintOrdersDocument, PrintOrderSummaryDocument } from './documents';
import type { PrintOrder } from './print-order';
import { OrderStatusBadge, PrintOrderDialog } from './print-order-parts';
import { StageBadges } from '@/features/production/stage-badges';

const VIEWS = ['OPEN', 'READY', 'UNCOLLECTED', 'COLLECTED', 'CANCELLED'] as const;
type View = (typeof VIEWS)[number];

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
  const paging = usePaging(JSON.stringify(filter));
  const { data, previousData, error } = useQuery(PrintOrdersDocument, {
    variables: {
      filter: { ...VIEW_FILTERS[filter.view], unpaidOnly: filter.unpaidOnly || null },
      first: paging.size,
      offset: paging.offset,
    },
    fetchPolicy: 'network-only',
  });
  const page = (data ?? previousData)?.printOrders;
  const summary = useQuery(PrintOrderSummaryDocument, { fetchPolicy: 'cache-and-network' });
  const t = useT();

  return (
    <>
      <PageHeader
        title={t('nav.printOrders')}
        description={t('orders.description')}
        action={
          role !== undefined &&
          canOpen(role, '/print-orders/new') && (
            <Button asChild fontWeight="bold">
              <NextLink href="/print-orders/new">
                <Plus />
                {t('orders.new')}
              </NextLink>
            </Button>
          )
        }
      />
      <PrintOrderFigures summary={summary.data?.printOrderSummary} />
      <DataTable
        title={t('table.printOrders')}
        description={t('table.printOrdersNote')}
        toolbar={
          <>
            <FilterSelect
              label={t('orders.show')}
              allLabel={t('orders.all')}
              value={filter.view}
              options={VIEWS.map((value) => ({ value, label: t(`orders.view.${value}`) }))}
              onChange={(view) => setFilter((current) => ({ ...current, view }))}
            />
            <LabeledSwitch
              label={t('orders.balanceOnly')}
              checked={filter.unpaidOnly}
              onChange={(unpaidOnly) => setFilter((current) => ({ ...current, unpaidOnly }))}
            />
          </>
        }
        columns={[
          { label: t('col.number') },
          { label: t('col.customer') },
          { label: t('col.shirts'), numeric: true },
          { label: t('col.stage') },
          { label: t('col.due') },
          { label: t('common.total'), numeric: true },
          { label: t('col.balance'), numeric: true },
          { label: t('common.status') },
        ]}
        footer={<PagingBar paging={paging} total={page?.total} />}
      >
        <PageRows
          page={page}
          error={error}
          empty={<EmptyNotice icon={Printer} title={t('orders.empty')} description={t('orders.emptyHint')} />}
          renderItem={(order) => <OrderRow order={order} onOpen={() => setOpen(order)} />}
        />
      </DataTable>
      {open && (
        <PrintOrderDialog
          order={open}
          canCancel={role !== undefined && isManager(role)}
          takesPayment={role !== undefined && takesPayment(role)}
          onClose={() => {
            setOpen(null);
            // A payment, a hand-over or a cancellation in the dialog changes the figures.
            void summary.refetch();
          }}
        />
      )}
    </>
  );
}

function OrderRow({ order, onOpen }: { order: PrintOrder; onOpen: () => void }) {
  const open = order.status === 'OPEN';
  const t = useT();
  const dates = useDates();
  return (
    <ClickableRow data-testid="print-order-row" onOpen={onOpen}>
      <Table.Cell>
        <OpenButton label={t('common.openNumber', { number: order.number })}>{order.number}</OpenButton>
      </Table.Cell>
      <Table.Cell>{order.customer.name}</Table.Cell>
      <NoWrapCell textAlign="end">{order.shirtCount}</NoWrapCell>
      <Table.Cell>{open && <StageBadges stage={order.stage} overdue={order.overdue} rush={order.rush} />}</Table.Cell>
      <NoWrapCell>{dates.date(order.dueDate)}</NoWrapCell>
      <NoWrapCell textAlign="end" fontWeight="bold">
        {formatMoney(order.total)}
      </NoWrapCell>
      <NoWrapCell textAlign="end">
        {open && (
          <Text as="span" color={order.balance > 0 ? 'orange.fg' : 'green.fg'}>
            {order.balance > 0 ? t('orders.toPay', { amount: formatMoney(order.balance) }) : t('orders.paid')}
          </Text>
        )}
      </NoWrapCell>
      <Table.Cell>
        <OrderStatusBadge order={order} />
      </Table.Cell>
    </ClickableRow>
  );
}

function PrintOrderFigures({ summary }: { summary: PrintOrderSummaryQuery['printOrderSummary'] | undefined }) {
  const t = useT();
  return (
    <StatRow>
      <StatTile icon={Printer} label={t('orderTiles.open')} value={summary && String(summary.openCount)} hint={t('orderTiles.openHint')} />
      <StatTile accent="green" icon={PackageCheck} label={t('orderTiles.ready')} value={summary && String(summary.readyCount)} hint={t('orderTiles.readyHint')} />
      <StatTile accent="red" icon={Clock} label={t('orderTiles.late')} value={summary && String(summary.lateCount)} hint={t('orderTiles.lateHint')} />
      <StatTile
        accent="orange"
        icon={ReceiptText}
        label={t('orderTiles.owed')}
        value={summary && formatMoney(summary.owingTotal)}
        hint={summary ? t(summary.owingCount === 1 ? 'orderTiles.owedOne' : 'orderTiles.owedMany', { count: summary.owingCount }) : ' '}
      />
    </StatRow>
  );
}
