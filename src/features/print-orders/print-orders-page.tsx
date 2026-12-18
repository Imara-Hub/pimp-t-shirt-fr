'use client';

import { useQuery } from '@apollo/client/react';
import { Button, Flex, Table, Text } from '@chakra-ui/react';
import { Plus, Printer } from 'lucide-react';
import NextLink from 'next/link';
import { useState } from 'react';
import { CursorPages, PageItems, type PageSlot } from '@/components/cursor-pages';
import { ClickableRow, DataTable, NoWrapCell, OpenButton } from '@/components/data-table';
import { EmptyNotice } from '@/components/empty-notice';
import { FilterSelect } from '@/components/filter-select';
import { LabeledSwitch } from '@/components/labeled-switch';
import { PageHeader } from '@/components/page-header';
import { MeDocument } from '@/features/auth/documents';
import type { PrintOrderFilter } from '@/gql/graphql';
import { canOpen, isManager, takesPayment } from '@/lib/access';
import { formatMoney } from '@/lib/money';
import { useDates, useT } from '@/lib/i18n/i18n';
import { PrintOrdersDocument } from './documents';
import type { PrintOrder } from './print-order';
import { OrderStatusBadge, PrintOrderDialog } from './print-order-parts';
import { StageBadges } from '@/features/production/stage-badges';

const PAGE_SIZE = 50;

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
      <Flex gap="4" marginBottom="4" alignItems="center" flexWrap="wrap">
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
      </Flex>
      <DataTable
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
      >
        <CursorPages
          key={JSON.stringify(filter)}
          renderPage={(slot) => <OrdersChunk filter={filter} slot={slot} onOpen={setOpen} />}
        />
      </DataTable>
      {open && (
        <PrintOrderDialog
          order={open}
          canCancel={role !== undefined && isManager(role)}
          takesPayment={role !== undefined && takesPayment(role)}
          onClose={() => setOpen(null)}
        />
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
  const t = useT();
  return (
    <PageItems
      page={data?.printOrders}
      error={error}
      slot={slot}
      empty={<EmptyNotice icon={Printer} title={t('orders.empty')} description={t('orders.emptyHint')} />}
      renderItem={(order) => <OrderRow order={order} onOpen={() => onOpen(order)} />}
    />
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
