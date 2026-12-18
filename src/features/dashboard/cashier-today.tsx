'use client';

import { useQuery } from '@apollo/client/react';
import { Skeleton, Text } from '@chakra-ui/react';
import { Wallet } from 'lucide-react';
import { ErrorAlert } from '@/components/error-alert';
import { Panel } from '@/components/panel';
import { MyShiftDocument } from '@/features/shifts/documents';
import { ShiftSummary } from '@/features/shifts/shift-parts';
import { readGraphQLError } from '@/lib/graphql/errors';
import { useT } from '@/lib/i18n/i18n';

/** The Cashier's day so far: today's shift, which starts from 0 each morning. */
export function CashierToday() {
  const { data, error } = useQuery(MyShiftDocument, { fetchPolicy: 'cache-and-network' });
  const t = useT();
  return (
    <Panel title={t('dash.myDay')} description={t('dash.myDayNote')} icon={Wallet}>
      {error ? (
        <ErrorAlert message={readGraphQLError(error).message} />
      ) : !data ? (
        <Skeleton height="32" borderRadius="xl" />
      ) : data.myShift ? (
        <ShiftSummary shift={data.myShift} />
      ) : (
        <Text color="fg.muted">{t('dash.dayNotStarted')}</Text>
      )}
    </Panel>
  );
}
