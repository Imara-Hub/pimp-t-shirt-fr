'use client';

import { useQuery } from '@apollo/client/react';
import { Badge, Card, Flex, HStack, Stack, Text } from '@chakra-ui/react';
import { ClipboardList } from 'lucide-react';
import { useState } from 'react';
import { CursorPages, PageItems, type PageSlot } from '@/components/cursor-pages';
import { EmptyNotice } from '@/components/empty-notice';
import { FilterSelect } from '@/components/filter-select';
import { ListRow } from '@/components/list-row';
import { PageHeader } from '@/components/page-header';
import { actorLabel } from '@/features/audit/labels';
import { useDates, useT } from '@/lib/i18n/i18n';
import { ProductsDocument } from '@/features/catalogue/documents';
import type { StockMovementsQuery, StockReason } from '@/gql/graphql';
import { formatAmount } from '@/lib/money';
import { productOptions } from '@/lib/validation/catalogue';
import { StockMovementsDocument } from './documents';
import { variantLabel } from './stock';

const PAGE_SIZE = 50;

const REASONS = ['RECEIVE', 'SALE', 'ADJUST', 'SPOILAGE', 'RESERVE', 'RELEASE', 'RETURN'] as const satisfies readonly StockReason[];

type Movement = StockMovementsQuery['stockMovements']['items'][number];

export function StockHistoryPage() {
  const [productId, setProductId] = useState('');
  const [reason, setReason] = useState<StockReason | ''>('');
  const t = useT();
  // Inactive products too: their old movements are still in the history.
  const products = useQuery(ProductsDocument, { variables: { includeInactive: true }, fetchPolicy: 'cache-and-network' }).data
    ?.products;

  return (
    <>
      <PageHeader title={t('nav.stockHistory')} description={t('stockHistory.description')} />

      <Flex direction={{ base: 'column', sm: 'row' }} gap="3" marginBottom="4">
        <FilterSelect label={t('stock.product')} allLabel={t('stockHistory.allProducts')} value={productId} options={productOptions(products ?? [])} onChange={setProductId} />
        <FilterSelect
          label={t('stockHistory.reason')}
          allLabel={t('stockHistory.allReasons')}
          value={reason}
          options={REASONS.map((value) => ({ value, label: t(`reason.${value}`) }))}
          onChange={setReason}
        />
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
  const t = useT();

  return (
    <PageItems
      page={data?.stockMovements}
      error={error}
      slot={slot}
      empty={<EmptyNotice icon={ClipboardList} title={t('stockHistory.empty')} />}
      renderItem={(movement) => <MovementRow movement={movement} />}
    />
  );
}

/** Holds move the reserved count; everything else moves what is on the shelf. */
const MOVES_RESERVED: ReadonlySet<StockReason> = new Set(['RESERVE', 'RELEASE']);

function MovementRow({ movement }: { movement: Movement }) {
  const up = movement.quantity > 0;
  const held = MOVES_RESERVED.has(movement.reason);
  const t = useT();
  const dates = useDates();
  return (
    <ListRow data-testid="movement-row">
      <Flex justifyContent="space-between" gap="3" flexWrap="wrap" alignItems="baseline">
        <Stack gap="0.5" minWidth="0">
          <HStack gap="2" flexWrap="wrap">
            <Badge variant="subtle" colorPalette={movement.reason === 'SPOILAGE' ? 'red' : 'brand'}>
              {t(`reason.${movement.reason}`)}
            </Badge>
            <Text fontWeight="semibold">{variantLabel(movement.variant)}</Text>
          </HStack>
          <Text fontSize="sm" color="fg.muted">
            {actorLabel(t, movement.actorName)} · {dates.time(movement.createdAt)}
          </Text>
        </Stack>
        <Stack gap="0" alignItems="flex-end">
          <Text fontWeight="bold" color={held ? 'fg' : up ? 'green.fg' : 'red.fg'}>
            {up ? '+' : '−'}
            {formatAmount(Math.abs(movement.quantity))}
            {held && t('stockHistory.held')}
          </Text>
          <Text fontSize="xs" color="fg.muted">
            {t('stockHistory.onHand', { count: formatAmount(movement.onHandAfter) })}
            {movement.reservedAfter > 0 && t('stockHistory.heldAfter', { count: formatAmount(movement.reservedAfter) })}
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
