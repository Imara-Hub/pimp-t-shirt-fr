'use client';

import { useQuery } from '@apollo/client/react';
import { Input, SimpleGrid, Skeleton, Stack, Text } from '@chakra-ui/react';
import { useState } from 'react';
import { AmountRow } from '@/components/amount-row';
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
        <SimpleGrid columns={{ base: 1, md: 2 }} gap="6" data-testid="day-summary">
          <Stack gap="2">
            <Text fontWeight="semibold">{t('daySummary.sold')}</Text>
            <AmountRow left={t('daySummary.money')} right={formatMoney(report.money.total)} strong />
            {report.byMethod.map((paid) => (
              <AmountRow key={paid.method} left={t(`payment.${paid.method}`)} right={formatMoney(paid.amount)} />
            ))}
            <AmountRow left={t('daySummary.sales')} right={String(report.money.salesCount)} />
            <AmountRow left={t('daySummary.shirts')} right={String(report.shirtsSold)} />
            <AmountRow left={t('daySummary.printOrders')} right={String(report.printOrdersTaken)} />
          </Stack>
          <Stack gap="2">
            <Text fontWeight="semibold">{t('daySummary.left')}</Text>
            <AmountRow left={t('daySummary.available')} right={String(report.stock.available)} strong />
            <AmountRow left={t('daySummary.reserved')} right={String(report.stock.reserved)} />
            <AmountRow left={t('daySummary.low')} right={String(report.stock.lowCount)} />
            <AmountRow left={t('daySummary.out')} right={String(report.stock.outCount)} />
          </Stack>
        </SimpleGrid>
      ) : (
        !error && <Skeleton height="40" borderRadius="xl" />
      )}
    </Panel>
  );
}
