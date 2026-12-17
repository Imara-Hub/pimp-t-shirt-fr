'use client';

import { useQuery } from '@apollo/client/react';
import { Box, Button, Card, Flex, Heading, SimpleGrid, Skeleton, Stack, Text } from '@chakra-ui/react';
import { Pencil } from 'lucide-react';
import { useState } from 'react';
import { ErrorAlert } from '@/components/error-alert';
import { PageHeader } from '@/components/page-header';
import { readGraphQLError } from '@/lib/graphql/errors';
import { formatMoney } from '@/lib/money';
import { findPrintPrice, PRINT_SIDES, PRINT_SIZES, sidesLabel } from '@/lib/validation/catalogue';
import { PricingDocument } from './documents';
import { FeesDialog, PrintPriceDialog, type PrintSlot } from './pricing-dialogs';

export function PricingPage() {
  const { data, error } = useQuery(PricingDocument);
  const [editing, setEditing] = useState<PrintSlot | null>(null);
  const [editingFees, setEditingFees] = useState(false);

  const slot = (printSize: PrintSlot['printSize'], sides: 1 | 2): PrintSlot => {
    const set = findPrintPrice(data?.printPrices, printSize, sides);
    return { printSize, sides, price: set?.price ?? null, cost: set?.cost ?? null };
  };

  return (
    <>
      <PageHeader title="Print prices & fees" description="What a DTF print adds to each shirt, and the fixed order fees." />

      <ErrorAlert message={error ? readGraphQLError(error).message : null} marginBottom="4" />

      <Stack gap="6">
        <Card.Root borderRadius="2xl" borderWidth="0">
          <Card.Body gap="4">
            <Heading size="md">DTF print prices</Heading>
            <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} gap="3">
              {PRINT_SIZES.map((printSize) => (
                <Box key={printSize} borderWidth="1px" borderColor="border.muted" borderRadius="xl" padding="4">
                  <Text fontWeight="extrabold" fontSize="xl" marginBottom="3">
                    {printSize}
                  </Text>
                  <Stack gap="2">
                    {PRINT_SIDES.map((sides) =>
                      data ? (
                        <PriceCell key={sides} slot={slot(printSize, sides)} onEdit={setEditing} />
                      ) : (
                        <Skeleton key={sides} height="14" />
                      ),
                    )}
                  </Stack>
                </Box>
              ))}
            </SimpleGrid>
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

      {editing && <PrintPriceDialog slot={editing} onClose={() => setEditing(null)} />}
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

function PriceCell({ slot, onEdit }: { slot: PrintSlot; onEdit: (slot: PrintSlot) => void }) {
  const label = `${slot.printSize}, ${sidesLabel(slot.sides).toLowerCase()}`;
  return (
    <Button
      variant="subtle"
      height="auto"
      paddingY="2.5"
      justifyContent="space-between"
      textAlign="left"
      onClick={() => onEdit(slot)}
      aria-label={`Edit ${label}`}
    >
      <Box>
        <Text fontSize="xs" color="fg.muted" fontWeight="medium">
          {sidesLabel(slot.sides)}
        </Text>
        {slot.price != null ? (
          <Text fontWeight="bold">{formatMoney(slot.price)}</Text>
        ) : (
          <Text fontWeight="medium" color="fg.subtle">
            Not set
          </Text>
        )}
        {slot.cost != null && (
          <Text fontSize="xs" color="fg.muted" fontWeight="normal">
            Cost {formatMoney(slot.cost)}
          </Text>
        )}
      </Box>
      <Pencil />
    </Button>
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
