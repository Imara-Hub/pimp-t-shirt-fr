'use client';

import { useQuery } from '@apollo/client/react';
import { Badge, Box, Button, Card, Flex, Heading, SimpleGrid, Skeleton, Stack, Text } from '@chakra-ui/react';
import { Pencil } from 'lucide-react';
import { useState } from 'react';
import { ErrorAlert } from '@/components/error-alert';
import { PageHeader } from '@/components/page-header';
import { readGraphQLError } from '@/lib/graphql/errors';
import { formatMoney } from '@/lib/money';
import { DTF_SHEET_PRICE, DTF_SHEET_SIZE } from '@/lib/validation/print-order';
import { PricingDocument } from './documents';
import { FeesDialog } from './pricing-dialogs';

export function PricingPage() {
  const { data, error } = useQuery(PricingDocument);
  const [editingFees, setEditingFees] = useState(false);

  return (
    <>
      <PageHeader title="Print prices & fees" description="What DTF printing costs the customer, and the fixed order fees." />

      <ErrorAlert message={error ? readGraphQLError(error).message : null} marginBottom="4" />

      <Stack gap="6">
        <Card.Root borderRadius="2xl" borderWidth="0">
          <Card.Body gap="4">
            <Flex justifyContent="space-between" alignItems="center" gap="3">
              <Heading size="md">DTF printing</Heading>
              <Badge variant="subtle">Fixed price</Badge>
            </Flex>
            <Box borderWidth="1px" borderColor="border.muted" borderRadius="xl" padding="4" maxWidth="md" data-testid="dtf-sheet-price">
              <Text fontWeight="semibold">Per sheet of {DTF_SHEET_SIZE}</Text>
              <Text fontSize="2xl" fontWeight="extrabold" letterSpacing="tight">
                {formatMoney(DTF_SHEET_PRICE)}
              </Text>
              <Text fontSize="sm" color="fg.muted">
                Charged by whole sheets, for all the designs on an order, wherever they go on the shirt.
              </Text>
            </Box>
          </Card.Body>
        </Card.Root>

        <Card.Root borderRadius="2xl" borderWidth="0">
          <Card.Body gap="4">
            <Flex justifyContent="space-between" alignItems="center" gap="3">
              <Heading size="md">Fees</Heading>
              <Button size="sm" variant="outline" disabled={!data} onClick={() => setEditingFees(true)}>
                <Pencil />
                Edit fees
              </Button>
            </Flex>
            <SimpleGrid columns={{ base: 1, sm: 2 }} gap="3">
              <Fee label="Design fee" note="Added to every print order" amount={data?.pricingSettings.designFee} />
              <Fee label="Rush fee" note="Added to rush print orders" amount={data?.pricingSettings.rushFee} />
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
