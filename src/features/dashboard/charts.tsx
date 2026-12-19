import { Box, HStack, Skeleton, Stack, Text } from '@chakra-ui/react';
import type { ReportQuery } from '@/gql/graphql';
import { formatMoney } from '@/lib/money';
import { PAYMENT_COLOURS } from '@/lib/payments';
import { useLanguage, useT, type Translate } from '@/lib/i18n/i18n';
import { compactMoney, dayLabel } from './summary';

type Report = ReportQuery['report'];

const salesLabel = (t: Translate, count: number) => t(count === 1 ? 'common.saleOne' : 'common.saleMany', { count });

export interface BarRow {
  key: string;
  label: string;
  value: number;
  /** The figure written at the end of the row. */
  valueText: string;
  /** What a screen reader hears for the row, when the label and figure are not enough. */
  summary?: string;
  /** Drawn darker: today, or the row that matters most. */
  strong?: boolean;
}

/**
 * Labelled rows, each with a thin bar under it whose length is its share of the largest: the days of the week, the
 * best sellers, the busy hours. One colour throughout; `strong` rows are darker.
 */
export function BarList({ rows, testId, rowTestId }: { rows: BarRow[]; testId?: string; rowTestId?: string }) {
  const top = Math.max(...rows.map((row) => row.value), 1);
  return (
    <Stack gap="3.5" data-testid={testId}>
      {rows.map((row) => (
        <Stack
          key={row.key}
          gap="1.5"
          tabIndex={row.summary ? 0 : undefined}
          aria-label={row.summary}
          title={row.summary}
          outline="none"
          borderRadius="sm"
          _focusVisible={{ boxShadow: '0 0 0 2px var(--chakra-colors-brand-muted)' }}
          data-testid={rowTestId}
        >
          <HStack justifyContent="space-between" gap="3" fontSize="sm">
            <Text fontWeight="semibold" truncate>
              {row.label}
            </Text>
            <Text fontSize="xs" color="fg.muted" whiteSpace="nowrap">
              {row.valueText}
            </Text>
          </HStack>
          <Box height="2" borderRadius="full" background="bg.muted" overflow="hidden" aria-hidden>
            <Box
              height="full"
              width={`${(row.value / top) * 100}%`}
              minWidth={row.value > 0 ? '2' : '0'}
              borderRadius="full"
              background={row.strong ? 'brand.solid' : 'brand.300'}
            />
          </Box>
        </Stack>
      ))}
    </Stack>
  );
}

/** Money in for each of the days, oldest first, today darker. */
export function DailyMoneyBars({ days }: { days: Report['days'] | undefined }) {
  const t = useT();
  const language = useLanguage();
  if (!days) return <Skeleton height="64" borderRadius="lg" />;
  return (
    <BarList
      testId="daily-money-chart"
      rowTestId="day-bar"
      rows={days.map((day, index) => {
        const today = index === days.length - 1;
        return {
          key: day.date,
          label: today ? t('dash.todayBar') : dayLabel(day.date, language),
          value: Math.max(day.total, 0),
          valueText: day.salesCount === 0 && day.total === 0 ? t('dash.noSales') : formatMoney(day.total),
          summary: `${dayLabel(day.date, language)}: ${formatMoney(day.total)}, ${salesLabel(t, day.salesCount)}`,
          strong: today,
        };
      })}
    />
  );
}

const RADIUS = 52;
const STROKE = 16;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
/** The white gap between two slices, along the ring. */
const GAP = 2;

/** How the money came in: a ring split by payment method with the total inside, and a legend with amounts and shares. */
export function PaymentDonut({ methods, caption }: { methods: Report['byMethod'] | undefined; caption: string }) {
  const t = useT();
  if (!methods) return <Skeleton height="40" borderRadius="lg" />;
  const rows = methods.filter((row) => row.amount > 0).sort((a, b) => b.amount - a.amount);
  const total = rows.reduce((sum, row) => sum + row.amount, 0);
  if (rows.length === 0) return <Text color="fg.muted">{t('dash.noMoney')}</Text>;
  const starts = rows.map((_, index) => rows.slice(0, index).reduce((sum, row) => sum + (row.amount / total) * CIRCUMFERENCE, 0));
  return (
    <Stack direction={{ base: 'column', sm: 'row' }} gap="6" alignItems="center" data-testid="payment-method-bars">
      <Box position="relative" width="36" height="36" flexShrink={0}>
        <svg viewBox="0 0 140 140" width="100%" height="100%" role="img" aria-label={caption}>
          <circle cx="70" cy="70" r={RADIUS} fill="none" stroke="var(--chakra-colors-bg-muted)" strokeWidth={STROKE} />
          {rows.map((row, index) => {
            const length = (row.amount / total) * CIRCUMFERENCE;
            const visible = rows.length > 1 ? Math.max(length - GAP, 1) : length;
            return (
              <circle
                key={row.method}
                cx="70"
                cy="70"
                r={RADIUS}
                fill="none"
                stroke={PAYMENT_COLOURS[row.method].chart}
                strokeWidth={STROKE}
                strokeDasharray={`${visible} ${CIRCUMFERENCE - visible}`}
                strokeDashoffset={-(starts[index] ?? 0)}
                transform="rotate(-90 70 70)"
              >
                <title>{`${t(`payment.${row.method}`)}: ${formatMoney(row.amount)}`}</title>
              </circle>
            );
          })}
        </svg>
        <Stack position="absolute" inset="0" gap="0" alignItems="center" justifyContent="center" pointerEvents="none">
          <Text fontSize="xl" fontWeight="bold" lineHeight="short">
            {compactMoney(total)}
          </Text>
          <Text fontSize="2xs" color="fg.muted">
            {caption}
          </Text>
        </Stack>
      </Box>
      <Stack gap="2.5" flex="1" width="full">
        {rows.map((row) => (
          <HStack key={row.method} gap="2.5" fontSize="sm">
            <Box width="2.5" height="2.5" borderRadius="full" flexShrink={0} style={{ background: PAYMENT_COLOURS[row.method].chart }} />
            <Text fontWeight="medium" flex="1" whiteSpace="nowrap">
              {t(`payment.${row.method}`)}
            </Text>
            <Text color="fg.muted" fontSize="xs" whiteSpace="nowrap">
              {formatMoney(row.amount)} ({Math.round((row.amount / total) * 100)}%)
            </Text>
          </HStack>
        ))}
      </Stack>
    </Stack>
  );
}

export interface HourColumn {
  hour: number;
  count: number;
  /** Read out and shown on hover, e.g. "11:00 · 2 sales". */
  summary: string;
}

/** How tall the tallest column is; the rest scale to it. */
const COLUMN_AREA = 112;

/**
 * Sales by hour as short columns side by side, the hour under each: the shape of the day in one glance, much shorter
 * than a row per hour. The busiest hour is solid blue, the others light; a count sits on each hour that sold.
 */
export function HourColumns({ hours, testId }: { hours: HourColumn[]; testId?: string }) {
  const top = Math.max(...hours.map((row) => row.count), 1);
  const busiest = Math.max(...hours.map((row) => row.count));
  return (
    <HStack gap="1.5" alignItems="flex-end" data-testid={testId}>
      {hours.map((row) => (
        <Stack
          key={row.hour}
          flex="1"
          minWidth="0"
          gap="1.5"
          alignItems="center"
          tabIndex={0}
          aria-label={row.summary}
          title={row.summary}
          outline="none"
          borderRadius="sm"
          _focusVisible={{ boxShadow: '0 0 0 2px var(--chakra-colors-brand-muted)' }}
        >
          <Text fontSize="2xs" fontWeight="semibold" color="fg.muted" minHeight="4" aria-hidden>
            {row.count > 0 ? row.count : ''}
          </Text>
          <Box
            width="full"
            maxWidth="8"
            height={`${row.count > 0 ? Math.max((row.count / top) * COLUMN_AREA, 6) : 3}px`}
            borderTopRadius="sm"
            borderBottomRadius="0"
            background={row.count === 0 ? 'bg.muted' : row.count === busiest ? 'brand.solid' : 'brand.300'}
            aria-hidden
          />
          <Text fontSize="2xs" color="fg.muted" aria-hidden>
            {row.hour}
          </Text>
        </Stack>
      ))}
    </HStack>
  );
}

