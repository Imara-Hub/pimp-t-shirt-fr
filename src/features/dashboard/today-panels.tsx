'use client';

import { useQuery } from '@apollo/client/react';
import { Badge, HStack, Skeleton, Stack, Text } from '@chakra-ui/react';
import { ArrowRight, Clock3, Package, ReceiptText, Trophy } from 'lucide-react';
import NextLink from 'next/link';
import type { ReactNode } from 'react';
import { Panel } from '@/components/panel';
import type { DashboardTodayQuery, ReportQuery } from '@/gql/graphql';
import type { AppPath } from '@/lib/access';
import { formatMoney } from '@/lib/money';
import { useDates, useT } from '@/lib/i18n/i18n';
import { rangeMoments } from '@/features/reports/ranges';
import { SalesDocument } from '@/features/sales/documents';
import { SaleStatusBadge } from '@/features/sales/sale-parts';
import { LowStockDocument } from '@/features/stock/documents';
import { stockLevel } from '@/features/stock/stock';
import { BarList } from './charts';
import { busyHours } from './summary';

type Today = DashboardTodayQuery['report'] | undefined;

/** How many sales, balances and sizes the lists on the dashboard show. */
const LISTED = 5;

/** A link at the top right of a panel to the page with the whole list. */
export function ViewAll({ href, children }: { href: AppPath; children: string }) {
  return (
    <NextLink href={href}>
      <HStack gap="1" fontSize="sm" fontWeight="semibold" color="brand.fg" whiteSpace="nowrap" _hover={{ textDecoration: 'underline' }}>
        <Text>{children}</Text>
        <ArrowRight size={14} />
      </HStack>
    </NextLink>
  );
}

/** The two figures beside the greeting: the biggest sale and the shirts sold today. */
export function TodayHighlights({ today }: { today: Today }) {
  const t = useT();
  const figures = [
    { label: t('dash.biggestSale'), value: today && formatMoney(today.biggestSale) },
    { label: t('dash.shirtsToday'), value: today?.shirtsSold.toString() },
  ];
  return (
    <HStack
      gap="0"
      alignSelf={{ base: 'stretch', md: 'flex-start' }}
      borderWidth="1px"
      borderColor="border.muted"
      borderRadius="xl"
      background="bg"
      boxShadow="xs"
      data-testid="today-highlights"
    >
      {figures.map((figure, index) => (
        <Stack key={figure.label} gap="0.5" paddingX="4" paddingY="2.5" flex="1" borderStartWidth={index > 0 ? '1px' : '0'} borderColor="border.muted">
          <Text fontSize="2xs" fontWeight="semibold" color="fg.muted" textTransform="uppercase" letterSpacing="0.04em" whiteSpace="nowrap">
            {figure.label}
          </Text>
          {figure.value === undefined ? <Skeleton height="5" width="20" /> : <Text fontWeight="bold">{figure.value}</Text>}
        </Stack>
      ))}
    </HStack>
  );
}

export function TopSellers({ today }: { today: Today }) {
  const t = useT();
  return (
    <Panel title={t('dash.topSellers')} description={t('dash.topSellersNote')} icon={Trophy}>
      {!today ? (
        <Skeleton height="40" borderRadius="lg" />
      ) : today.topSellers.length === 0 ? (
        <Text color="fg.muted">{t('dash.nothingSold')}</Text>
      ) : (
        <BarList
          testId="top-sellers"
          rows={today.topSellers.map((row, index) => ({
            key: row.productName,
            label: row.productName,
            value: row.quantity,
            valueText: t('dash.soldCount', { count: row.quantity }),
            strong: index === 0,
          }))}
        />
      )}
    </Panel>
  );
}

export function BusyHours({ today }: { today: Today }) {
  const t = useT();
  return (
    <Panel title={t('dash.busyHours')} description={t('dash.busyHoursNote')} icon={Clock3}>
      {!today ? (
        <Skeleton height="40" borderRadius="lg" />
      ) : (
        <BarList
          testId="busy-hours"
          rows={busyHours(today.byHour).map((row) => ({
            key: String(row.hour),
            label: `${row.hour}:00`,
            value: row.salesCount,
            valueText: row.salesCount === 0 ? t('dash.noSales') : t(row.salesCount === 1 ? 'common.saleOne' : 'common.saleMany', { count: row.salesCount }),
          }))}
        />
      )}
    </Panel>
  );
}

/** One entry of a list on the dashboard: a bold line, a quiet line under it, and a figure or chip on the right. */
function ItemRow({ title, subtitle, end, muted = false }: { title: string; subtitle: ReactNode; end: ReactNode; muted?: boolean }) {
  return (
    <HStack
      gap="3"
      paddingX="3.5"
      paddingY="3"
      borderWidth="1px"
      borderColor="border.muted"
      borderRadius="lg"
      justifyContent="space-between"
      opacity={muted ? 0.65 : 1}
      data-testid="dash-item"
    >
      <Stack gap="0.5" minWidth="0">
        <Text fontWeight="semibold" truncate>
          {title}
        </Text>
        <Text fontSize="sm" color="fg.muted" truncate>
          {subtitle}
        </Text>
      </Stack>
      <HStack gap="2.5" flexShrink={0}>
        {end}
      </HStack>
    </HStack>
  );
}

/** The latest till sales today, newest first. */
export function RecentSales({ today }: { today: string }) {
  const t = useT();
  const dates = useDates();
  const { data } = useQuery(SalesDocument, {
    variables: { filter: rangeMoments({ from: today, to: today }), first: LISTED, offset: 0 },
    fetchPolicy: 'cache-and-network',
  });
  const sales = data?.sales.items;
  return (
    <Panel
      title={t('dash.recentSales')}
      description={t('dash.recentSalesNote')}
      action={<ViewAll href="/sales">{t('dash.viewAll')}</ViewAll>}
    >
      {!sales ? (
        <Skeleton height="40" borderRadius="lg" />
      ) : sales.length === 0 ? (
        <Text color="fg.muted">{t('dash.noSalesToday')}</Text>
      ) : (
        <Stack gap="2.5">
          {sales.map((sale) => (
            <ItemRow
              key={sale.id}
              title={[...new Set(sale.lines.map((line) => line.productName))].join(' + ')}
              subtitle={[sale.customer?.name ?? t('dash.walkIn'), sale.cashierName, dates.clock(sale.createdAt)].join(' • ')}
              muted={sale.status === 'REFUNDED'}
              end={
                <>
                  <Text fontWeight="bold" whiteSpace="nowrap" textDecoration={sale.status === 'REFUNDED' ? 'line-through' : undefined}>
                    {formatMoney(sale.total)}
                  </Text>
                  <SaleStatusBadge sale={sale} />
                </>
              }
            />
          ))}
        </Stack>
      )}
    </Panel>
  );
}

/** Print orders that still owe money: the total, how many, and the ones due soonest. */
export function Balances({ unpaid }: { unpaid: ReportQuery['report']['unpaid'] | undefined }) {
  const t = useT();
  const dates = useDates();
  return (
    <Panel
      title={t('dash.balances')}
      description={t('dash.balancesNote')}
      action={<ViewAll href="/print-orders">{t('dash.viewAll')}</ViewAll>}
    >
      {!unpaid ? (
        <Skeleton height="32" borderRadius="lg" />
      ) : unpaid.count === 0 ? (
        <HStack gap="2" color="fg.muted">
          <ReceiptText size={16} aria-hidden />
          <Text>{t('dash.nothingOwed')}</Text>
        </HStack>
      ) : (
        <Stack gap="3">
          <HStack justifyContent="space-between">
            <Text color="fg.muted">{t('dash.totalOwed')}</Text>
            <Text fontWeight="bold" color="orange.fg">
              {formatMoney(unpaid.total)}
            </Text>
          </HStack>
          <HStack justifyContent="space-between">
            <Text color="fg.muted">{t('dash.ordersOwing')}</Text>
            <Text fontWeight="bold">{unpaid.count}</Text>
          </HStack>
          <Stack gap="2.5" marginTop="1">
            {unpaid.orders.slice(0, LISTED).map((order) => (
              <ItemRow
                key={order.id}
                title={order.customer.name}
                subtitle={`${order.number} • ${dates.date(order.dueDate)}`}
                end={
                  <Badge colorPalette="orange" variant="subtle" whiteSpace="nowrap">
                    {formatMoney(order.balance)}
                  </Badge>
                }
              />
            ))}
          </Stack>
        </Stack>
      )}
    </Panel>
  );
}

/** Sizes at or below their low-stock level, sold out first: the same list as the bell in the top bar. */
export function StockWatchlist() {
  const t = useT();
  const { data } = useQuery(LowStockDocument, { fetchPolicy: 'cache-and-network' });
  const variants = data && [...data.lowStock].sort((a, b) => a.available - b.available).slice(0, LISTED);
  return (
    <Panel
      title={t('dash.watchlist')}
      description={t('dash.watchlistNote')}
      action={<ViewAll href="/stock">{t('dash.viewAll')}</ViewAll>}
    >
      {!variants ? (
        <Skeleton height="32" borderRadius="lg" />
      ) : variants.length === 0 ? (
        <HStack gap="2" color="fg.muted">
          <Package size={16} aria-hidden />
          <Text>{t('dash.allStocked')}</Text>
        </HStack>
      ) : (
        <Stack gap="2.5">
          {variants.map((variant) => {
            const out = stockLevel(variant) === 'out';
            return (
              <ItemRow
                key={variant.id}
                title={variant.product.name}
                subtitle={`${variant.colour} • ${variant.size}`}
                end={
                  <Badge colorPalette={out ? 'red' : 'orange'} variant="subtle" whiteSpace="nowrap">
                    {out ? t('dash.soldOut') : t('dash.left', { count: variant.available })}
                  </Badge>
                }
              />
            );
          })}
        </Stack>
      )}
    </Panel>
  );
}
