'use client';

import { useQuery } from '@apollo/client/react';
import { Input, SimpleGrid, Skeleton } from '@chakra-ui/react';
import { useState } from 'react';
import { FigureRows, TableView } from '@/components/data-table';
import { ErrorAlert } from '@/components/error-alert';
import { Panel } from '@/components/panel';
import { ReportDocument } from '@/features/reports/documents';
import { readGraphQLError } from '@/lib/graphql/errors';
import { useT } from '@/lib/i18n/i18n';
import { formatMoney } from '@/lib/money';
import { shopToday } from '@/lib/time';

/** One shop day for the Owner and Manager: what was sold and how it was paid, and what is left on the shelf now. */
export function DaySummary() {
  const today = shopToday();
  const [day, setDay] = useState(today);
  const t = useT();
  const { data, error } = useQuery(ReportDocument, {
    variables: { input: { from: day, to: day } },
    fetchPolicy: 'cache-and-network',
  });
  const report = data?.report;

  return (
    <Panel
      title={t('daySummary.title')}
      description={t('daySummary.note')}
      action={
        <Input
          type="date"
          size="sm"
          width="auto"
          max={today}
          value={day}
          aria-label={t('daySummary.day')}
          onChange={(event) => event.target.value && setDay(event.target.value)}
        />
      }
    >
      <ErrorAlert message={error ? readGraphQLError(error).message : null} />
      {report ? (
        <SimpleGrid columns={{ base: 1, md: 2 }} gap={{ base: '4', md: '8' }} alignItems="start" data-testid="day-summary">
          <TableView columns={[{ label: t('daySummary.sold') }, { label: t('col.amount'), numeric: true }]}>
            <FigureRows
              rows={[
                { label: t('daySummary.money'), value: formatMoney(report.money.total), strong: true },
                ...report.byMethod.map((paid) => ({ label: t(`payment.${paid.method}`), value: formatMoney(paid.amount) })),
                { label: t('daySummary.sales'), value: String(report.money.salesCount) },
                { label: t('daySummary.shirts'), value: String(report.shirtsSold) },
                { label: t('daySummary.printOrders'), value: String(report.printOrdersTaken) },
              ]}
            />
          </TableView>
          <TableView columns={[{ label: t('daySummary.left') }, { label: t('col.howMany'), numeric: true }]}>
            <FigureRows
              rows={[
                { label: t('daySummary.available'), value: String(report.stock.available), strong: true },
                { label: t('daySummary.reserved'), value: String(report.stock.reserved) },
                { label: t('daySummary.low'), value: String(report.stock.lowCount) },
                { label: t('daySummary.out'), value: String(report.stock.outCount) },
              ]}
            />
          </TableView>
        </SimpleGrid>
      ) : (
        !error && <Skeleton height="40" borderRadius="xl" />
      )}
    </Panel>
  );
}
