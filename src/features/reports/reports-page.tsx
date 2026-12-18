'use client';

import { useQuery } from '@apollo/client/react';
import { Badge, Box, Button, Flex, HStack, SimpleGrid, Stack, Table, Text } from '@chakra-ui/react';
import { Banknote, Printer, Receipt, ShoppingCart } from 'lucide-react';
import { useState } from 'react';
import { AmountRow } from '@/components/amount-row';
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
        <StatTile icon={Banknote} label={t('reports.moneyIn')} value={money && formatMoney(money.total)} hint={t('reports.moneyInHint')} />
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
          icon={Printer}
          label={t('reports.print')}
          value={money && formatMoney(money.printPayments - money.printRefunds)}
          hint={money ? t('reports.printHint', { amount: formatMoney(money.printRefunds) }) : ' '}
        />
        <StatTile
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
          <SimpleGrid columns={{ base: 1, lg: 2 }} gap="5" alignItems="start">
            <Panel title={t('reports.byMethod')}>
              <Stack gap="2" data-testid="report-methods">
                {report.byMethod.length === 0 && <Text color="fg.muted">{t('reports.noMoney')}</Text>}
                {report.byMethod.map((row) => (
                  <AmountRow key={row.method} left={t(`payment.${row.method}`)} right={formatMoney(row.amount)} />
                ))}
              </Stack>
            </Panel>
            <MarginPanel margin={report.margin} />
          </SimpleGrid>
          {report.days.length > 1 && <DaysPanel days={report.days} />}
          <SimpleGrid columns={{ base: 1, lg: 2 }} gap="5" alignItems="start">
            <UnpaidPanel unpaid={report.unpaid} />
            <StockPanel stock={report.stock} />
          </SimpleGrid>
          <ShiftsPanel shifts={report.shifts} difference={report.cashDifference} />
        </>
      )}
    </Stack>
  );
}

function MarginPanel({ margin }: { margin: Report['margin'] }) {
  const percent = marginPercent(margin.revenue, margin.profit);
  const t = useT();
  return (
    <Panel title={t('reports.margin')} action={percent !== null && <Badge colorPalette="green">{percent}%</Badge>}>
      <Stack gap="2" data-testid="report-margin">
        <AmountRow left={t('reports.sold')} right={formatMoney(margin.revenue)} />
        <AmountRow left={t('reports.cost')} right={formatMoney(margin.cost)} />
        <AmountRow left={t('reports.profit')} right={formatMoney(margin.profit)} strong />
      </Stack>
    </Panel>
  );
}

function DaysPanel({ days }: { days: Report['days'] }) {
  const t = useT();
  const dates = useDates();
  return (
    <Panel title={t('reports.byDay')}>
      <Table.ScrollArea>
        <Table.Root size="sm" data-testid="report-days">
          <Table.Header>
            <Table.Row>
              <Table.ColumnHeader>{t('reports.day')}</Table.ColumnHeader>
              <Table.ColumnHeader textAlign="end">{t('reports.sales')}</Table.ColumnHeader>
              <Table.ColumnHeader textAlign="end">{t('reports.tillColumn')}</Table.ColumnHeader>
              <Table.ColumnHeader textAlign="end">{t('reports.print')}</Table.ColumnHeader>
              <Table.ColumnHeader textAlign="end">{t('common.total')}</Table.ColumnHeader>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {days.map((day) => (
              <Table.Row key={day.date}>
                <Table.Cell>{dates.date(`${day.date}T12:00:00+03:00`)}</Table.Cell>
                <Table.Cell textAlign="end">{day.salesCount}</Table.Cell>
                <Table.Cell textAlign="end">{formatMoney(day.tillNet)}</Table.Cell>
                <Table.Cell textAlign="end">{formatMoney(day.printNet)}</Table.Cell>
                <Table.Cell textAlign="end" fontWeight="semibold">
                  {formatMoney(day.total)}
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Root>
      </Table.ScrollArea>
    </Panel>
  );
}

function UnpaidPanel({ unpaid }: { unpaid: Report['unpaid'] }) {
  const t = useT();
  const dates = useDates();
  return (
    <Panel title={t('reports.unpaid')} action={<Text fontWeight="bold">{formatMoney(unpaid.total)}</Text>}>
      <Stack gap="2" data-testid="report-unpaid">
        <Text fontSize="sm" color="fg.muted">
          {unpaid.count === 0
            ? t('reports.allPaid')
            : t(unpaid.count === 1 ? 'reports.owesOne' : 'reports.owesMany', { count: unpaid.count })}
        </Text>
        {unpaid.orders.map((order) => (
          <AmountRow
            key={order.id}
            left={t('reports.unpaidLine', { number: order.number, name: order.customer.name, date: dates.date(order.dueDate) })}
            right={formatMoney(order.balance)}
          />
        ))}
      </Stack>
    </Panel>
  );
}

function StockPanel({ stock }: { stock: Report['stock'] }) {
  const t = useT();
  return (
    <Panel title={t('reports.stock')}>
      <Stack gap="2" data-testid="report-stock">
        <AmountRow left={t('reports.onShelf')} right={t('common.shirtMany', { count: stock.onHand })} />
        <AmountRow left={t('reports.held')} right={t('common.shirtMany', { count: stock.reserved })} />
        <AmountRow left={t('reports.free')} right={t('common.shirtMany', { count: stock.available })} strong />
        <AmountRow left={t('reports.lowOut')} right={`${stock.lowCount} / ${stock.outCount}`} />
        <AmountRow left={t('reports.atCost')} right={formatMoney(stock.costValue)} />
        <AmountRow left={t('reports.atPrice')} right={formatMoney(stock.priceValue)} />
      </Stack>
    </Panel>
  );
}

function ShiftsPanel({ shifts, difference }: { shifts: Report['shifts']; difference: number }) {
  const t = useT();
  const dates = useDates();
  return (
    <Panel title={t('reports.cashUps')} action={<DifferenceBadge difference={difference} />}>
      {shifts.length === 0 ? (
        <Text color="fg.muted">{t('reports.noShifts')}</Text>
      ) : (
        <Table.ScrollArea>
          <Table.Root size="sm" data-testid="report-shifts">
            <Table.Header>
              <Table.Row>
                <Table.ColumnHeader>{t('reports.who')}</Table.ColumnHeader>
                <Table.ColumnHeader>{t('reports.closed')}</Table.ColumnHeader>
                <Table.ColumnHeader textAlign="end">{t('reports.expected')}</Table.ColumnHeader>
                <Table.ColumnHeader textAlign="end">{t('reports.counted')}</Table.ColumnHeader>
                <Table.ColumnHeader textAlign="end">{t('reports.difference')}</Table.ColumnHeader>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {shifts.map((shift) => (
                <Table.Row key={shift.id}>
                  <Table.Cell>{shift.userName}</Table.Cell>
                  <Table.Cell>{shift.closedAt ? dates.time(shift.closedAt) : ''}</Table.Cell>
                  <Table.Cell textAlign="end">{formatMoney(shift.expectedCash)}</Table.Cell>
                  <Table.Cell textAlign="end">{shift.countedCash !== null && formatMoney(shift.countedCash)}</Table.Cell>
                  <Table.Cell textAlign="end">
                    {shift.cashDifference !== null && <DifferenceBadge difference={shift.cashDifference} />}
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Root>
        </Table.ScrollArea>
      )}
    </Panel>
  );
}
