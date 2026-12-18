'use client';

import { useQuery } from '@apollo/client/react';
import { Avatar, Badge, HStack, SimpleGrid, Table, Text } from '@chakra-ui/react';
import { Banknote, Receipt, RotateCcw, Shirt } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { ClickableRow, DataTable, NoWrapCell, OpenButton } from '@/components/data-table';
import { EmptyNotice } from '@/components/empty-notice';
import { FilterSelect } from '@/components/filter-select';
import { PageHeader } from '@/components/page-header';
import { PageRows, PagingBar, usePaging } from '@/components/paging';
import { StatTile } from '@/components/stat-tile';
import { MeDocument } from '@/features/auth/documents';
import { addDays, presetRanges, rangeMoments, type Preset } from '@/features/reports/ranges';
import { StaffDocument } from '@/features/staff/documents';
import type { PaymentMethod, SaleFilter, SaleStatus } from '@/gql/graphql';
import { isManager } from '@/lib/access';
import { useDates, useT } from '@/lib/i18n/i18n';
import { formatMoney } from '@/lib/money';
import { shopToday } from '@/lib/time';
import type { Sale } from './cart';
import { SalesDocument, SalesSummaryDocument } from './documents';
import { SaleDialog, SaleStatusBadge } from './sale-parts';

const STATUSES = ['COMPLETED', 'REFUNDED'] as const satisfies readonly SaleStatus[];

/** A colour for each way of paying, so a column of them reads at a glance. */
const METHOD_COLOURS: Record<PaymentMethod, string> = {
  CASH: 'green',
  MPESA: 'red',
  MIXX_BY_YAS: 'blue',
  AIRTEL_MONEY: 'orange',
  HALOPESA: 'purple',
  BANK: 'gray',
};

export function SalesPage() {
  const role = useQuery(MeDocument).data?.me.role;
  const manages = role !== undefined && isManager(role);
  const [status, setStatus] = useState<SaleStatus | ''>('');
  const [period, setPeriod] = useState<Preset | ''>('');
  const [cashierId, setCashierId] = useState('');
  const [open, setOpen] = useState<Sale | null>(null);
  // Only the Owner may list the staff, so only the Owner picks a cashier.
  const staff = useQuery(StaffDocument, { skip: role !== 'OWNER' }).data?.users;
  const t = useT();
  const presets = presetRanges(t, shopToday());
  const range = presets.find((preset) => preset.key === period)?.range;
  const filter: SaleFilter = { status: status || null, cashierId: cashierId || null, ...(range ? rangeMoments(range) : {}) };

  return (
    <>
      <PageHeader title={t('nav.sales')} description={manages ? t('sales.allDescription') : t('sales.ownDescription')} />
      <SalesFigures filter={filter} />
      <SalesTable
        filter={filter}
        onOpen={setOpen}
        toolbar={
          <>
            <FilterSelect
              label={t('sales.period')}
              allLabel={t('sales.anyDay')}
              value={period}
              options={presets.map((preset) => ({ value: preset.key, label: preset.label }))}
              onChange={setPeriod}
            />
            <FilterSelect
              label={t('common.status')}
              allLabel={t('sales.all')}
              value={status}
              options={STATUSES.map((value) => ({ value, label: t(`sales.${value}`) }))}
              onChange={setStatus}
            />
            {staff && (
              <FilterSelect
                label={t('col.cashier')}
                allLabel={t('sales.allCashiers')}
                value={cashierId}
                options={staff
                  .filter((member) => member.role !== 'PRINT_OPERATOR')
                  .map((member) => ({ value: member.id, label: member.name }))}
                onChange={setCashierId}
              />
            )}
          </>
        }
      />
      {open && <SaleDialog sale={open} canRefund={manages} onClose={() => setOpen(null)} />}
    </>
  );
}

/** What the sales the filters match add up to, over every page. */
function SalesFigures({ filter }: { filter: SaleFilter }) {
  const { data, previousData } = useQuery(SalesSummaryDocument, { variables: { filter }, fetchPolicy: 'network-only' });
  const summary = (data ?? previousData)?.salesSummary;
  const t = useT();
  return (
    <SimpleGrid columns={{ base: 2, lg: 4 }} gap={{ base: '3', md: '4' }} marginBottom="5">
      <StatTile
        icon={Receipt}
        label={t('sales.count')}
        value={summary && String(summary.completedCount)}
        hint={t('sales.shirtsHint', { count: summary?.shirtsSold ?? 0 })}
      />
      <StatTile
        accent="green"
        icon={Banknote}
        label={t('sales.moneyTaken')}
        value={summary && formatMoney(summary.completedTotal)}
        hint={t('sales.moneyHint')}
      />
      <StatTile
        accent="teal"
        icon={Shirt}
        label={t('sales.average')}
        value={summary && formatMoney(summary.completedCount ? Math.round(summary.completedTotal / summary.completedCount) : 0)}
        hint={t('sales.averageHint')}
      />
      <StatTile
        accent="red"
        icon={RotateCcw}
        label={t('sales.refundedTotal')}
        value={summary && formatMoney(summary.refundedTotal)}
        hint={t('sales.refundedHint', { count: summary?.refundedCount ?? 0 })}
      />
    </SimpleGrid>
  );
}

/** The sales matching `filter`, a page at a time, under the filters in `toolbar`; here and for one person's sales on the Staff page. */
export function SalesTable({ filter, onOpen, toolbar }: { filter: SaleFilter; onOpen: (sale: Sale) => void; toolbar?: ReactNode }) {
  const paging = usePaging(JSON.stringify(filter));
  const { data, previousData, error } = useQuery(SalesDocument, {
    variables: { filter, first: paging.size, offset: paging.offset },
    fetchPolicy: 'network-only',
  });
  const page = (data ?? previousData)?.sales;
  const t = useT();
  return (
    <DataTable
      columns={[
        { label: t('col.number') },
        { label: t('col.time') },
        { label: t('col.cashier') },
        { label: t('col.customer') },
        { label: t('col.shirts'), numeric: true },
        { label: t('col.paidBy') },
        { label: t('common.total'), numeric: true },
        { label: t('common.status') },
      ]}
      toolbar={toolbar}
      footer={<PagingBar paging={paging} total={page?.total} />}
    >
      <PageRows
        page={page}
        error={error}
        empty={<EmptyNotice icon={Receipt} title={t('sales.empty')} />}
        renderItem={(sale) => <SaleRow sale={sale} onOpen={() => onOpen(sale)} />}
      />
    </DataTable>
  );
}

/** "Today, 14:05", "Yesterday, 09:12", or the date and time further back. */
function useWhen(): (iso: string) => string {
  const t = useT();
  const dates = useDates();
  const today = shopToday();
  const yesterday = addDays(today, -1);
  return (iso) => {
    const day = shopToday(new Date(iso));
    if (day === today) return t('sales.todayAt', { time: dates.clock(iso) });
    if (day === yesterday) return t('sales.yesterdayAt', { time: dates.clock(iso) });
    return dates.time(iso);
  };
}

function SaleRow({ sale, onOpen }: { sale: Sale; onOpen: () => void }) {
  const items = sale.lines.reduce((sum, line) => sum + line.quantity, 0);
  const methods = [...new Set(sale.payments.map((payment) => payment.method))];
  const refunded = sale.status === 'REFUNDED';
  const when = useWhen();
  const t = useT();
  return (
    <ClickableRow data-testid="sale-row" onOpen={onOpen} color={refunded ? 'fg.muted' : undefined}>
      <Table.Cell>
        <OpenButton label={t('common.openNumber', { number: sale.number })}>{sale.number}</OpenButton>
      </Table.Cell>
      <NoWrapCell>{when(sale.createdAt)}</NoWrapCell>
      <Table.Cell>
        <HStack gap="2">
          <Avatar.Root size="2xs" colorPalette="brand">
            <Avatar.Fallback name={sale.cashierName} />
          </Avatar.Root>
          <Text whiteSpace="nowrap">{sale.cashierName}</Text>
        </HStack>
      </Table.Cell>
      <Table.Cell color={sale.customer ? undefined : 'fg.subtle'}>{sale.customer?.name ?? '—'}</Table.Cell>
      <NoWrapCell textAlign="end">{items}</NoWrapCell>
      <Table.Cell>
        <HStack gap="1">
          {methods.map((method) => (
            <Badge key={method} size="sm" variant="subtle" colorPalette={METHOD_COLOURS[method]}>
              {t(`payment.${method}`)}
            </Badge>
          ))}
        </HStack>
      </Table.Cell>
      <NoWrapCell textAlign="end">
        <Text as="span" fontWeight="bold" textDecoration={refunded ? 'line-through' : undefined}>
          {formatMoney(sale.total)}
        </Text>
      </NoWrapCell>
      <Table.Cell>
        <SaleStatusBadge sale={sale} />
      </Table.Cell>
    </ClickableRow>
  );
}
