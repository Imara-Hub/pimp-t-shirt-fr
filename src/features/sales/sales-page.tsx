'use client';

import { useApolloClient, useQuery } from '@apollo/client/react';
import { Avatar, Badge, Button, HStack, Input, Stack, Table, Text } from '@chakra-ui/react';
import { Banknote, Download, Receipt, RotateCcw, Shirt } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { ClickableRow, DataTable, NoWrapCell, OpenButton } from '@/components/data-table';
import { EmptyNotice } from '@/components/empty-notice';
import { ErrorAlert } from '@/components/error-alert';
import { BOX_STYLE } from '@/components/form/box-style';
import { FilterSelect } from '@/components/filter-select';
import { PageHeader } from '@/components/page-header';
import { PageRows, PagingBar, usePaging } from '@/components/paging';
import { SearchBox } from '@/components/search-box';
import { StatRow } from '@/components/stat-row';
import { StatTile } from '@/components/stat-tile';
import { MeDocument } from '@/features/auth/documents';
import { addDays, dayStart, presetRanges, type Preset } from '@/features/reports/ranges';
import { StaffDocument } from '@/features/staff/documents';
import type { SaleFilter, SaleStatus } from '@/gql/graphql';
import { isManager } from '@/lib/access';
import { useDates, useT } from '@/lib/i18n/i18n';
import { formatMoney } from '@/lib/money';
import { PAYMENT_COLOURS } from '@/lib/payments';
import { readGraphQLError } from '@/lib/graphql/errors';
import { shopToday } from '@/lib/time';
import { useDebouncedValue } from '@/lib/use-debounced-value';
import type { Sale } from './cart';
import { SalesDocument, SalesSummaryDocument } from './documents';
import { SaleDialog, SaleStatusBadge } from './sale-parts';
import { salesCsv } from './sales-csv';

const STATUSES = ['COMPLETED', 'REFUNDED'] as const satisfies readonly SaleStatus[];
/** The period list's entry while the dates were typed in by hand. */
const CHOSEN = 'chosen' as const;
/** Sales fetched a page at a time for the CSV file: the most the server gives at once. */
const EXPORT_PAGE = 200;

export function SalesPage() {
  const role = useQuery(MeDocument).data?.me.role;
  const manages = role !== undefined && isManager(role);
  const [status, setStatus] = useState<SaleStatus | ''>('');
  // Shop days, both included; either may be left open.
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [search, setSearch] = useState('');
  const settledSearch = useDebouncedValue(search.trim());
  const [cashierId, setCashierId] = useState('');
  const [open, setOpen] = useState<Sale | null>(null);
  // Only the Owner may list the staff, so only the Owner picks a cashier.
  const staff = useQuery(StaffDocument, { skip: role !== 'OWNER' }).data?.users;
  const t = useT();
  const presets = presetRanges(t, shopToday());
  // The period list follows the dates: a preset when they match one, "Chosen dates" when typed in by hand.
  const period = presets.find((preset) => preset.range.from === from && preset.range.to === to)?.key ?? (from || to ? CHOSEN : '');
  const choosePeriod = (key: Preset | typeof CHOSEN | '') => {
    if (key === CHOSEN) return;
    const range = presets.find((preset) => preset.key === key)?.range;
    setFrom(range?.from ?? '');
    setTo(range?.to ?? '');
  };
  const filter: SaleFilter = {
    status: status || null,
    cashierId: cashierId || null,
    ...(from ? { from: dayStart(from) } : {}),
    ...(to ? { to: dayStart(addDays(to, 1)) } : {}),
    ...(settledSearch ? { search: settledSearch } : {}),
  };

  return (
    <>
      <PageHeader
        title={t('nav.sales')}
        description={manages ? t('sales.allDescription') : t('sales.ownDescription')}
        action={<SalesActions filter={filter} />}
      />
      <SalesFigures filter={filter} />
      <SalesTable
        filter={filter}
        onOpen={setOpen}
        title={t('table.sales')}
        description={t('table.salesNote')}
        toolbar={
          <>
            <SearchBox label={t('sales.search')} placeholder={t('sales.searchPlaceholder')} value={search} onChange={setSearch} flex="1" minWidth={{ md: '56' }} />
            <FilterSelect
              label={t('sales.period')}
              allLabel={t('sales.anyDay')}
              value={period}
              options={[
                ...presets.map((preset) => ({ value: preset.key, label: preset.label })),
                ...(period === CHOSEN ? [{ value: CHOSEN, label: t('sales.chosenDates') }] : []),
              ]}
              onChange={choosePeriod}
            />
            <DateBox label={t('sales.from')} value={from} max={to || undefined} onChange={setFrom} />
            <DateBox label={t('sales.to')} value={to} min={from || undefined} onChange={setTo} />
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

/** A shop day typed or picked in a compact box, for the filter bar; its label is read out, not shown. */
function DateBox({ label, value, onChange, min, max }: { label: string; value: string; onChange: (value: string) => void; min?: string | undefined; max?: string | undefined }) {
  return (
    <Input
      type="date"
      aria-label={label}
      title={label}
      value={value}
      min={min}
      max={max}
      onChange={(event) => onChange(event.target.value)}
      width={{ base: 'full', md: '44' }}
      {...BOX_STYLE}
    />
  );
}

/** Top right of the page: how many refunds the filters match, and the matching sales as a CSV file. */
function SalesActions({ filter }: { filter: SaleFilter }) {
  const { data, previousData } = useQuery(SalesSummaryDocument, { variables: { filter }, fetchPolicy: 'network-only' });
  const refunded = (data ?? previousData)?.salesSummary.refundedCount ?? 0;
  const client = useApolloClient();
  const t = useT();
  const dates = useDates();
  const [exporting, setExporting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function exportCsv() {
    setExporting(true);
    setProblem(null);
    try {
      const sales: Sale[] = [];
      for (;;) {
        const { data: page } = await client.query({
          query: SalesDocument,
          variables: { filter, first: EXPORT_PAGE, offset: sales.length },
          fetchPolicy: 'network-only',
        });
        const items = page?.sales.items ?? [];
        sales.push(...items);
        if (items.length < EXPORT_PAGE || sales.length >= (page?.sales.total ?? 0)) break;
      }
      download(`sales-${shopToday()}.csv`, salesCsv(sales, t, dates));
    } catch (error) {
      setProblem(readGraphQLError(error).message);
    } finally {
      setExporting(false);
    }
  }

  return (
    <Stack gap="2" alignItems={{ base: 'stretch', sm: 'flex-end' }}>
      <HStack gap="2.5" justifyContent={{ base: 'space-between', sm: 'flex-end' }}>
        {refunded > 0 && (
          <Badge colorPalette="red" variant="subtle" size="lg" data-testid="refunded-chip">
            {t('sales.refundedChip', { count: refunded })}
          </Badge>
        )}
        <Button variant="outline" onClick={exportCsv} loading={exporting} fontWeight="semibold" background="bg">
          <Download />
          {t('sales.exportCsv')}
        </Button>
      </HStack>
      <ErrorAlert message={problem} />
    </Stack>
  );
}

/** Hand the browser a file to save. */
function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

/** What the sales the filters match add up to, over every page. */
function SalesFigures({ filter }: { filter: SaleFilter }) {
  const { data, previousData } = useQuery(SalesSummaryDocument, { variables: { filter }, fetchPolicy: 'network-only' });
  const summary = (data ?? previousData)?.salesSummary;
  const t = useT();
  return (
    <StatRow>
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
    </StatRow>
  );
}

/** The sales matching `filter`, a page at a time, under the filters in `toolbar`; here and for one person's sales on the Staff page. */
export function SalesTable({
  filter,
  onOpen,
  title,
  description,
  toolbar,
}: {
  filter: SaleFilter;
  onOpen: (sale: Sale) => void;
  title?: string;
  description?: string;
  toolbar?: ReactNode;
}) {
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
      title={title}
      description={description}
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
            <Badge key={method} size="sm" variant="subtle" colorPalette={PAYMENT_COLOURS[method].palette}>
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
