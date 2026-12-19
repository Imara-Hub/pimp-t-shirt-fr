'use client';

import { useQuery } from '@apollo/client/react';
import { HStack, Skeleton, Stack, Text } from '@chakra-ui/react';
import { Wallet } from 'lucide-react';
import { ErrorAlert } from '@/components/error-alert';
import { MyShiftDocument } from '@/features/shifts/documents';
import { ShiftSummary } from '@/features/shifts/shift-parts';
import { readGraphQLError } from '@/lib/graphql/errors';
import { useT } from '@/lib/i18n/i18n';

/** The Cashier's day so far: today's shift, which starts from 0 each morning. */
export function CashierToday() {
  const { data, error } = useQuery(MyShiftDocument, { fetchPolicy: 'cache-and-network' });
  const t = useT();
  return (
    <Stack gap="2.5">
      <HStack gap="2" color="fg.muted">
        <Wallet size={16} />
        <Text fontWeight="semibold" color="fg">
          {t('dash.myDay')}
        </Text>
      </HStack>
      {error ? (
        <ErrorAlert message={readGraphQLError(error).message} />
      ) : !data ? (
        <Skeleton height="16" borderRadius="xl" />
      ) : data.myShift ? (
        <ShiftSummary shift={data.myShift} />
      ) : (
        <Text color="fg.muted" borderWidth="1px" borderColor="border.muted" borderRadius="xl" background="bg" paddingX="4" paddingY="3">
          {t('dash.dayNotStarted')}
        </Text>
      )}
    </Stack>
  );
}
