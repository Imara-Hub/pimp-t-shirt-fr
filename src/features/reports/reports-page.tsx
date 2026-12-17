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
import { PAYMENT_LABELS } from '@/lib/payments';
import { formatDate, formatTime, shopToday } from '@/lib/time';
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

  return (
    <>
      <PageHeader title="Reports" description="What came in, what it earned, who owes, and how the drawers counted up." />
      <Flex gap="3" marginBottom="5" alignItems="flex-end" flexWrap="wrap">
        <Box width="44">
          <DateField label="From" value={range.from} onChange={(from) => from && setRange((current) => ({ ...current, from }))} />
        </Box>
        <Box width="44">
          <DateField label="To" value={range.to} onChange={(to) => to && setRange((current) => ({ ...current, to }))} />
        </Box>
        <HStack gap="2" flexWrap="wrap" paddingBottom="1">
          {presetRanges(today).map((preset) => {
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
  return (
    <Stack gap="5">
      <SimpleGrid columns={{ base: 2, lg: 4 }} gap="4">
        <StatTile icon={Banknote} label="Money in" value={money && formatMoney(money.total)} hint="Less everything paid back" />
        <StatTile
          icon={ShoppingCart}
          label="Till sales"
          value={money && formatMoney(money.tillSales - money.tillRefunds)}
          hint={money ? `${money.salesCount} ${money.salesCount === 1 ? 'sale' : 'sales'}, ${formatMoney(money.tillRefunds)} refunded` : ' '}
        />
        <StatTile
          icon={Printer}
          label="Print orders"
          value={money && formatMoney(money.printPayments - money.printRefunds)}
          hint={money ? `${formatMoney(money.printRefunds)} paid back on cancelled orders` : ' '}
        />
        <StatTile
          icon={Receipt}
          label="Drawers"
          value={report && differenceLabel(report.cashDifference)}
          hint={report ? `${report.shifts.length} ${report.shifts.length === 1 ? 'shift' : 'shifts'} closed` : ' '}
        />
      </SimpleGrid>
      {report && (
        <>
          <SimpleGrid columns={{ base: 1, lg: 2 }} gap="5" alignItems="start">
            <Panel title="By payment method">
              <Stack gap="2" data-testid="report-methods">
                {report.byMethod.length === 0 && <Text color="fg.muted">No money taken.</Text>}
                {report.byMethod.map((row) => (
                  <AmountRow key={row.method} left={PAYMENT_LABELS[row.method]} right={formatMoney(row.amount)} />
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
  return (
    <Panel title="Margin" action={percent !== null && <Badge colorPalette="green">{percent}%</Badge>}>
      <Stack gap="2" data-testid="report-margin">
        <AmountRow left="Sold (till sales and collected orders)" right={formatMoney(margin.revenue)} />
        <AmountRow left="Cost of shirts and prints" right={formatMoney(margin.cost)} />
        <AmountRow left="Profit" right={formatMoney(margin.profit)} strong />
      </Stack>
    </Panel>
  );
}

function DaysPanel({ days }: { days: Report['days'] }) {
  return (
    <Panel title="By day">
      <Table.ScrollArea>
        <Table.Root size="sm" data-testid="report-days">
          <Table.Header>
            <Table.Row>
              <Table.ColumnHeader>Day</Table.ColumnHeader>
              <Table.ColumnHeader textAlign="end">Sales</Table.ColumnHeader>
              <Table.ColumnHeader textAlign="end">Till</Table.ColumnHeader>
              <Table.ColumnHeader textAlign="end">Print orders</Table.ColumnHeader>
              <Table.ColumnHeader textAlign="end">Total</Table.ColumnHeader>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {days.map((day) => (
              <Table.Row key={day.date}>
                <Table.Cell>{formatDate(`${day.date}T12:00:00+03:00`)}</Table.Cell>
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
  return (
    <Panel title="Unpaid balances" action={<Text fontWeight="bold">{formatMoney(unpaid.total)}</Text>}>
      <Stack gap="2" data-testid="report-unpaid">
        <Text fontSize="sm" color="fg.muted">
          {unpaid.count === 0
            ? 'Every open order is paid in full.'
            : `${unpaid.count} open ${unpaid.count === 1 ? 'order owes' : 'orders owe'} money, soonest due first.`}
        </Text>
        {unpaid.orders.map((order) => (
          <AmountRow
            key={order.id}
            left={`${order.number} · ${order.customer.name} · due ${formatDate(order.dueDate)}`}
            right={formatMoney(order.balance)}
          />
        ))}
      </Stack>
    </Panel>
  );
}

function StockPanel({ stock }: { stock: Report['stock'] }) {
  return (
    <Panel title="Stock now">
      <Stack gap="2" data-testid="report-stock">
        <AmountRow left="On the shelf" right={`${stock.onHand} shirts`} />
        <AmountRow left="Held for print orders" right={`${stock.reserved} shirts`} />
        <AmountRow left="Free to sell" right={`${stock.available} shirts`} strong />
        <AmountRow left="Sizes low / out" right={`${stock.lowCount} / ${stock.outCount}`} />
        <AmountRow left="Worth at cost" right={formatMoney(stock.costValue)} />
        <AmountRow left="Worth at selling price" right={formatMoney(stock.priceValue)} />
      </Stack>
    </Panel>
  );
}

function ShiftsPanel({ shifts, difference }: { shifts: Report['shifts']; difference: number }) {
  return (
    <Panel title="Shift cash-ups" action={<DifferenceBadge difference={difference} />}>
      {shifts.length === 0 ? (
        <Text color="fg.muted">No shifts were closed.</Text>
      ) : (
        <Table.ScrollArea>
          <Table.Root size="sm" data-testid="report-shifts">
            <Table.Header>
              <Table.Row>
                <Table.ColumnHeader>Who</Table.ColumnHeader>
                <Table.ColumnHeader>Closed</Table.ColumnHeader>
                <Table.ColumnHeader textAlign="end">Expected</Table.ColumnHeader>
                <Table.ColumnHeader textAlign="end">Counted</Table.ColumnHeader>
                <Table.ColumnHeader textAlign="end">Difference</Table.ColumnHeader>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {shifts.map((shift) => (
                <Table.Row key={shift.id}>
                  <Table.Cell>{shift.userName}</Table.Cell>
                  <Table.Cell>{shift.closedAt ? formatTime(shift.closedAt) : ''}</Table.Cell>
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
