'use client';

import { useQuery } from '@apollo/client/react';
import { Badge, Box, Button, Flex, HStack, SimpleGrid, Stack, Table, Text } from '@chakra-ui/react';
import { Banknote, CalendarDays, Package, Printer, Receipt, ShoppingCart, Wallet } from 'lucide-react';
import { useState } from 'react';
import { NoWrapCell, TableView } from '@/components/data-table';
import { ErrorAlert } from '@/components/error-alert';
import { DateField } from '@/components/form/fields';
import { PageHeader } from '@/components/page-header';
import { Panel } from '@/components/panel';
import { StatTile } from '@/components/stat-tile';
import type { ReportQuery } from '@/gql/graphql';
import { readGraphQLError } from '@/lib/graphql/errors';
import { formatMoney } from '@/lib/money';
import { useDates, useT } from '@/lib/i18n/i18n';
import { shopToday } from '@/lib/time';
import { DifferenceBadge } from '@/features/shifts/difference-badge';
import { differenceLabel } from '@/features/shifts/shift';
import { ReportDocument } from './documents';
import { marginPercent, presetRanges, type DateRange } from './ranges';

type Report = ReportQuery['report'];

export function ReportsPage() {
  const today = shopToday();
  const [range, setRange] = useState<DateRange>({ from: today, to: today });
  const { data, previousData, error } = useQuery(ReportDocument, { variables: { input: range }, fetchPolicy: 'network-only' });
  const report = (data ?? previousData)?.report;
  const t = useT();

  return (
    <>
      <PageHeader title={t('nav.reports')} description={t('reports.description')} />
      <Flex gap="3" marginBottom="5" alignItems="flex-end" flexWrap="wrap">
        <Box width="44">
          <DateField label={t('common.from')} value={range.from} onChange={(from) => from && setRange((current) => ({ ...current, from }))} />
        </Box>
        <Box width="44">
          <DateField label={t('common.to')} value={range.to} onChange={(to) => to && setRange((current) => ({ ...current, to }))} />
        </Box>
        <HStack gap="2" flexWrap="wrap" paddingBottom="1">
          {presetRanges(t, today).map((preset) => {
            const active = preset.range.from === range.from && preset.range.to === range.to;
            return (
              <Button key={preset.label} size="sm" variant={active ? 'solid' : 'outline'} onClick={() => setRange(preset.range)}>
                {preset.label}
              </Button>
            );
          })}
        </HStack>
      </Flex>
      <ErrorAlert message={error ? readGraphQLError(error).message : null} marginBottom="4" />
      <ReportBody report={report} />
    </>
  );
}

function ReportBody({ report }: { report: Report | undefined }) {
  const money = report?.money;
  const t = useT();
  return (
    <Stack gap="5">
      <SimpleGrid columns={{ base: 2, lg: 4 }} gap="4">
        <StatTile accent="green" icon={Banknote} label={t('reports.moneyIn')} value={money && formatMoney(money.total)} hint={t('reports.moneyInHint')} />
        <StatTile
          icon={ShoppingCart}
          label={t('reports.till')}
          value={money && formatMoney(money.tillSales - money.tillRefunds)}
          hint={
            money
              ? t(money.salesCount === 1 ? 'reports.tillHintOne' : 'reports.tillHintMany', {
                  count: money.salesCount,
                  amount: formatMoney(money.tillRefunds),
                })
              : ' '
          }
        />
        <StatTile
          accent="purple"
          icon={Printer}
          label={t('reports.print')}
          value={money && formatMoney(money.printPayments - money.printRefunds)}
          hint={money ? t('reports.printHint', { amount: formatMoney(money.printRefunds) }) : ' '}
        />
        <StatTile
          accent="orange"
          icon={Receipt}
          label={t('reports.drawers')}
          value={report && differenceLabel(t, report.cashDifference)}
          hint={
            report
              ? t(report.shifts.length === 1 ? 'reports.shiftsClosedOne' : 'reports.shiftsClosedMany', { count: report.shifts.length })
              : ' '
          }
        />
      </SimpleGrid>
      {report && (
        <>
          {/* Full-width blocks, in reading order: the money, the drawers it went through, what it earned, who still
              owes, and the shelf. */}
          <MethodsPanel byMethod={report.byMethod} total={report.money.total} />
          {report.days.length > 1 && <DaysPanel days={report.days} />}
          <ShiftsPanel shifts={report.shifts} difference={report.cashDifference} />
          <MarginPanel margin={report.margin} />
          <UnpaidPanel unpaid={report.unpaid} />
          <StockPanel stock={report.stock} />
        </>
      )}
    </Stack>
  );
}

/** Rows of a figure and its value, under a two-column heading. */
function FigureRows({ rows }: { rows: readonly { label: string; value: string; strong?: boolean }[] }) {
  return rows.map((row) => (
    <Table.Row key={row.label} fontWeight={row.strong ? 'bold' : undefined}>
      <Table.Cell>{row.label}</Table.Cell>
      <NoWrapCell textAlign="end">{row.value}</NoWrapCell>
    </Table.Row>
  ));
}

function MethodsPanel({ byMethod, total }: { byMethod: Report['byMethod']; total: number }) {
  const t = useT();
  return (
    <Panel title={t('reports.byMethod')} description={t('reports.byMethodNote')} icon={Wallet}>
      {byMethod.length === 0 ? (
        <Text color="fg.muted">{t('reports.noMoney')}</Text>
      ) : (
        <TableView
          testId="report-methods"
          columns={[{ label: t('col.paidBy') }, { label: t('col.amount'), numeric: true }, { label: t('col.share'), numeric: true }]}
        >
          {byMethod.map((row) => (
            <Table.Row key={row.method}>
              <Table.Cell>{t(`payment.${row.method}`)}</Table.Cell>
              <NoWrapCell textAlign="end">{formatMoney(row.amount)}</NoWrapCell>
              <NoWrapCell textAlign="end" color="fg.muted">
                {total > 0 ? `${Math.round((row.amount / total) * 100)}%` : ''}
              </NoWrapCell>
            </Table.Row>
          ))}
        </TableView>
      )}
    </Panel>
  );
}

function MarginPanel({ margin }: { margin: Report['margin'] }) {
  const percent = marginPercent(margin.revenue, margin.profit);
  const t = useT();
  return (
    <Panel title={t('reports.margin')} description={t('reports.marginNote')} action={percent !== null && <Badge colorPalette="green">{percent}%</Badge>}>
      <TableView testId="report-margin" columns={[{ label: t('col.item') }, { label: t('col.amount'), numeric: true }]}>
        <FigureRows
          rows={[
            { label: t('reports.sold'), value: formatMoney(margin.revenue) },
            { label: t('reports.cost'), value: formatMoney(margin.cost) },
            { label: t('reports.profit'), value: formatMoney(margin.profit), strong: true },
          ]}
        />
      </TableView>
    </Panel>
  );
}

function DaysPanel({ days }: { days: Report['days'] }) {
  const t = useT();
  const dates = useDates();
  return (
    <Panel title={t('reports.byDay')} description={t('reports.byDayNote')} icon={CalendarDays}>
      <TableView
        testId="report-days"
        columns={[
          { label: t('reports.day') },
          { label: t('reports.sales'), numeric: true },
          { label: t('reports.tillColumn'), numeric: true },
          { label: t('reports.print'), numeric: true },
          { label: t('common.total'), numeric: true },
        ]}
      >
        {days.map((day) => (
          <Table.Row key={day.date}>
            <NoWrapCell>{dates.date(`${day.date}T12:00:00+03:00`)}</NoWrapCell>
            <NoWrapCell textAlign="end">{day.salesCount}</NoWrapCell>
            <NoWrapCell textAlign="end">{formatMoney(day.tillNet)}</NoWrapCell>
            <NoWrapCell textAlign="end">{formatMoney(day.printNet)}</NoWrapCell>
            <NoWrapCell textAlign="end" fontWeight="semibold">
              {formatMoney(day.total)}
            </NoWrapCell>
          </Table.Row>
        ))}
      </TableView>
    </Panel>
  );
}

function UnpaidPanel({ unpaid }: { unpaid: Report['unpaid'] }) {
  const t = useT();
  const dates = useDates();
  return (
    <Panel title={t('reports.unpaid')} description={t('reports.unpaidNote')} action={<Text fontWeight="bold">{formatMoney(unpaid.total)}</Text>}>
      <Stack gap="3" data-testid="report-unpaid">
        <Text fontSize="sm" color="fg.muted">
          {unpaid.count === 0
            ? t('reports.allPaid')
            : t(unpaid.count === 1 ? 'reports.owesOne' : 'reports.owesMany', { count: unpaid.count })}
        </Text>
        {unpaid.orders.length > 0 && (
          <TableView
            columns={[
              { label: t('col.number') },
              { label: t('col.customer') },
              { label: t('col.due') },
              { label: t('col.balance'), numeric: true },
            ]}
          >
            {unpaid.orders.map((order) => (
              <Table.Row key={order.id}>
                <NoWrapCell fontWeight="semibold">{order.number}</NoWrapCell>
                <Table.Cell>{order.customer.name}</Table.Cell>
                <NoWrapCell>{dates.date(order.dueDate)}</NoWrapCell>
                <NoWrapCell textAlign="end">{formatMoney(order.balance)}</NoWrapCell>
              </Table.Row>
            ))}
          </TableView>
        )}
      </Stack>
    </Panel>
  );
}

function StockPanel({ stock }: { stock: Report['stock'] }) {
  const t = useT();
  return (
    <Panel title={t('reports.stock')} description={t('reports.stockNote')} icon={Package}>
      <TableView testId="report-stock" columns={[{ label: t('col.item') }, { label: t('col.amount'), numeric: true }]}>
        <FigureRows
          rows={[
            { label: t('reports.onShelf'), value: t('common.shirtMany', { count: stock.onHand }) },
            { label: t('reports.held'), value: t('common.shirtMany', { count: stock.reserved }) },
            { label: t('reports.free'), value: t('common.shirtMany', { count: stock.available }), strong: true },
            { label: t('reports.lowOut'), value: `${stock.lowCount} / ${stock.outCount}` },
            { label: t('reports.atCost'), value: formatMoney(stock.costValue) },
            { label: t('reports.atPrice'), value: formatMoney(stock.priceValue) },
          ]}
        />
      </TableView>
    </Panel>
  );
}

function ShiftsPanel({ shifts, difference }: { shifts: Report['shifts']; difference: number }) {
  const t = useT();
  const dates = useDates();
  return (
    <Panel title={t('reports.cashUps')} description={t('reports.cashUpsNote')} action={<DifferenceBadge difference={difference} />}>
      {shifts.length === 0 ? (
        <Text color="fg.muted">{t('reports.noShifts')}</Text>
      ) : (
        <TableView
          testId="report-shifts"
          columns={[
            { label: t('reports.who') },
            { label: t('reports.closed') },
            { label: t('reports.expected'), numeric: true },
            { label: t('reports.counted'), numeric: true },
            { label: t('reports.difference'), numeric: true },
          ]}
        >
          {shifts.map((shift) => (
            <Table.Row key={shift.id}>
              <Table.Cell>{shift.userName}</Table.Cell>
              <NoWrapCell>{shift.closedAt ? dates.time(shift.closedAt) : ''}</NoWrapCell>
              <NoWrapCell textAlign="end">{formatMoney(shift.expectedCash)}</NoWrapCell>
              <NoWrapCell textAlign="end">{shift.countedCash !== null && formatMoney(shift.countedCash)}</NoWrapCell>
              <NoWrapCell textAlign="end">
                {shift.cashDifference === null ? (
                  <Badge colorPalette="gray" variant="subtle">
                    {t('shifts.notCounted')}
                  </Badge>
                ) : (
                  <DifferenceBadge difference={shift.cashDifference} />
                )}
              </NoWrapCell>
            </Table.Row>
          ))}
        </TableView>
      )}
    </Panel>
  );
}
