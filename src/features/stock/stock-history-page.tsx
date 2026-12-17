'use client';

import { useQuery } from '@apollo/client/react';
import { Badge, Card, EmptyState, Flex, HStack, Stack, Text } from '@chakra-ui/react';
import { ClipboardList } from 'lucide-react';
import { useState } from 'react';
import { CursorPages, LoadMore, PagePending, type PageSlot } from '@/components/cursor-pages';
import { FilterSelect } from '@/components/filter-select';
import { ListRow } from '@/components/list-row';
import { PageHeader } from '@/components/page-header';
import { actorLabel, formatTime } from '@/features/audit/labels';
import { ProductsDocument } from '@/features/catalogue/documents';
import type { StockMovementsQuery, StockReason } from '@/gql/graphql';
import { formatAmount } from '@/lib/money';
import { productOptions } from '@/lib/validation/catalogue';
import { StockMovementsDocument } from './documents';
import { REASON_LABELS, variantLabel } from './stock';

const PAGE_SIZE = 50;

const REASON_OPTIONS = (Object.keys(REASON_LABELS) as StockReason[]).map((reason) => ({
  value: reason,
  label: REASON_LABELS[reason],
}));

type Movement = StockMovementsQuery['stockMovements']['items'][number];

export function StockHistoryPage() {
  const [productId, setProductId] = useState('');
  const [reason, setReason] = useState<StockReason | ''>('');
  // Inactive products too: their old movements are still in the history.
  const products = useQuery(ProductsDocument, { variables: { includeInactive: true }, fetchPolicy: 'cache-and-network' }).data
    ?.products;

  return (
    <>
      <PageHeader title="Stock history" description="Every delivery, sale, correction and hold, newest first." />

      <Flex direction={{ base: 'column', sm: 'row' }} gap="3" marginBottom="4">
        <FilterSelect label="Product" allLabel="All products" value={productId} options={productOptions(products ?? [])} onChange={setProductId} />
        <FilterSelect label="Reason" allLabel="All reasons" value={reason} options={REASON_OPTIONS} onChange={setReason} />
      </Flex>

      <Card.Root borderRadius="2xl" borderWidth="0">
        <Stack gap="0">
          <CursorPages
            key={`${productId}-${reason}`}
            renderPage={(slot) => <MovementsChunk productId={productId} reason={reason} slot={slot} />}
          />
        </Stack>
      </Card.Root>
    </>
  );
}

function MovementsChunk({ productId, reason, slot }: { productId: string; reason: StockReason | ''; slot: PageSlot }) {
  const { data, error } = useQuery(StockMovementsDocument, {
    variables: {
      filter: { productId: productId || null, reason: reason || null },
      first: PAGE_SIZE,
      after: slot.after,
    },
    fetchPolicy: 'network-only',
  });

  if (!data) return <PagePending error={error} />;
  const { items, nextCursor } = data.stockMovements;
  if (items.length === 0 && slot.after === null) {
    return (
      <EmptyState.Root>
        <EmptyState.Content>
          <EmptyState.Indicator>
            <ClipboardList />
          </EmptyState.Indicator>
          <EmptyState.Title>No stock changes yet</EmptyState.Title>
        </EmptyState.Content>
      </EmptyState.Root>
    );
  }

  return (
    <>
      {items.map((movement) => (
        <MovementRow key={movement.id} movement={movement} />
      ))}
      <LoadMore slot={slot} nextCursor={nextCursor} />
    </>
  );
}

/** Holds move the reserved count; everything else moves what is on the shelf. */
const MOVES_RESERVED: ReadonlySet<StockReason> = new Set(['RESERVE', 'RELEASE']);

function MovementRow({ movement }: { movement: Movement }) {
  const up = movement.quantity > 0;
  const held = MOVES_RESERVED.has(movement.reason);
  return (
    <ListRow data-testid="movement-row">
      <Flex justifyContent="space-between" gap="3" flexWrap="wrap" alignItems="baseline">
        <Stack gap="0.5" minWidth="0">
          <HStack gap="2" flexWrap="wrap">
            <Badge variant="subtle" colorPalette={movement.reason === 'SPOILAGE' ? 'red' : 'brand'}>
              {REASON_LABELS[movement.reason]}
            </Badge>
            <Text fontWeight="semibold">{variantLabel(movement.variant)}</Text>
          </HStack>
          <Text fontSize="sm" color="fg.muted">
            {actorLabel(movement.actorName)} · {formatTime(movement.createdAt)}
          </Text>
        </Stack>
        <Stack gap="0" alignItems="flex-end">
          <Text fontWeight="bold" color={held ? 'fg' : up ? 'green.fg' : 'red.fg'}>
            {up ? '+' : '−'}
            {formatAmount(Math.abs(movement.quantity))}
            {held && ' held'}
          </Text>
          <Text fontSize="xs" color="fg.muted">
            {formatAmount(movement.onHandAfter)} on hand
            {movement.reservedAfter > 0 && `, ${formatAmount(movement.reservedAfter)} held`}
          </Text>
        </Stack>
      </Flex>
      {movement.note && (
        <Text fontSize="sm" color="fg.muted" marginTop="1">
          {movement.note}
        </Text>
      )}
    </ListRow>
  );
}
