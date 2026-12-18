'use client';

import { useQuery } from '@apollo/client/react';
import { Badge, Box, Button, Card, Flex, Heading, SimpleGrid, Skeleton, Stack, Text } from '@chakra-ui/react';
import { Pencil } from 'lucide-react';
import { useState } from 'react';
import { ErrorAlert } from '@/components/error-alert';
import { PageHeader } from '@/components/page-header';
import { readGraphQLError } from '@/lib/graphql/errors';
import { formatMoney } from '@/lib/money';
import { useT } from '@/lib/i18n/i18n';
import { DTF_SHEET_PRICE, DTF_SHEET_SIZE } from '@/lib/validation/print-order';
import { PricingDocument } from './documents';
import { FeesDialog } from './pricing-dialogs';

export function PricingPage() {
  const { data, error } = useQuery(PricingDocument);
  const [editingFees, setEditingFees] = useState(false);
  const t = useT();

  return (
    <>
      <PageHeader title={t('nav.pricing')} description={t('pricing.description')} />

      <ErrorAlert message={error ? readGraphQLError(error).message : null} marginBottom="4" />

      <Stack gap="6">
        <Card.Root borderRadius="xl" borderColor="border.muted" boxShadow="xs">
          <Card.Body gap="4">
            <Flex justifyContent="space-between" alignItems="center" gap="3">
              <Heading size="md">{t('pricing.dtf')}</Heading>
              <Badge variant="subtle">{t('pricing.fixed')}</Badge>
            </Flex>
            <Box borderWidth="1px" borderColor="border.muted" borderRadius="xl" padding="4" maxWidth="md" data-testid="dtf-sheet-price">
              <Text fontWeight="semibold">{t('pricing.perSheet', { size: DTF_SHEET_SIZE })}</Text>
              <Text fontSize="2xl" fontWeight="extrabold" letterSpacing="tight">
                {formatMoney(DTF_SHEET_PRICE)}
              </Text>
              <Text fontSize="sm" color="fg.muted">
                {t('pricing.sheetHint')}
              </Text>
            </Box>
          </Card.Body>
        </Card.Root>

        <Card.Root borderRadius="xl" borderColor="border.muted" boxShadow="xs">
          <Card.Body gap="4">
            <Flex justifyContent="space-between" alignItems="center" gap="3">
              <Heading size="md">{t('pricing.fees')}</Heading>
              <Button size="sm" variant="outline" disabled={!data} onClick={() => setEditingFees(true)}>
                <Pencil />
                {t('pricing.editFees')}
              </Button>
            </Flex>
            <SimpleGrid columns={{ base: 1, sm: 2 }} gap="3">
              <Fee label={t('print.designFee')} note={t('pricing.designNote')} amount={data?.pricingSettings.designFee} />
              <Fee label={t('print.rushFee')} note={t('pricing.rushNote')} amount={data?.pricingSettings.rushFee} />
            </SimpleGrid>
          </Card.Body>
        </Card.Root>
      </Stack>

      {editingFees && data && (
        <FeesDialog
          designFee={data.pricingSettings.designFee}
          rushFee={data.pricingSettings.rushFee}
          onClose={() => setEditingFees(false)}
        />
      )}
    </>
  );
}

function Fee({ label, note, amount }: { label: string; note: string; amount: number | undefined }) {
  return (
    <Box borderWidth="1px" borderColor="border.muted" borderRadius="xl" padding="4">
      <Text fontWeight="semibold">{label}</Text>
      {amount === undefined ? (
        <Skeleton height="7" marginY="1" />
      ) : (
        <Text fontSize="2xl" fontWeight="extrabold" letterSpacing="tight">
          {formatMoney(amount)}
        </Text>
      )}
      <Text fontSize="sm" color="fg.muted">
        {note}
      </Text>
    </Box>
  );
}
