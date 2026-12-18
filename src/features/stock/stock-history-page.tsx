'use client';

import { useQuery } from '@apollo/client/react';
import { Badge, Flex, Table, Text } from '@chakra-ui/react';
import { ClipboardList } from 'lucide-react';
import { useState } from 'react';
import { CursorPages, PageItems, type PageSlot } from '@/components/cursor-pages';
import { DataTable, NoWrapCell } from '@/components/data-table';
import { EmptyNotice } from '@/components/empty-notice';
import { FilterSelect } from '@/components/filter-select';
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

      <DataTable
        columns={[
          { label: t('col.time') },
          { label: t('col.shirt') },
          { label: t('common.reason') },
          { label: t('col.change'), numeric: true },
          { label: t('col.after'), numeric: true },
          { label: t('col.by') },
          { label: t('common.note') },
        ]}
      >
        <CursorPages
          key={`${productId}-${reason}`}
          renderPage={(slot) => <MovementsChunk productId={productId} reason={reason} slot={slot} />}
        />
      </DataTable>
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
    <Table.Row data-testid="movement-row">
      <NoWrapCell>{dates.time(movement.createdAt)}</NoWrapCell>
      <Table.Cell fontWeight="semibold">{variantLabel(movement.variant)}</Table.Cell>
      <Table.Cell>
        <Badge variant="subtle" colorPalette={movement.reason === 'SPOILAGE' ? 'red' : 'brand'}>
          {t(`reason.${movement.reason}`)}
        </Badge>
      </Table.Cell>
      <NoWrapCell textAlign="end" fontWeight="bold" color={held ? 'fg' : up ? 'green.fg' : 'red.fg'}>
        {up ? '+' : '−'}
        {formatAmount(Math.abs(movement.quantity))}
        {held && t('stockHistory.held')}
      </NoWrapCell>
      <NoWrapCell textAlign="end">
        <Text as="span">{t('stockHistory.onHand', { count: formatAmount(movement.onHandAfter) })}</Text>
        {movement.reservedAfter > 0 && (
          <Text as="span" color="fg.muted">
            {t('stockHistory.heldAfter', { count: formatAmount(movement.reservedAfter) })}
          </Text>
        )}
      </NoWrapCell>
      <Table.Cell>{actorLabel(t, movement.actorName)}</Table.Cell>
      <Table.Cell color="fg.muted" minWidth="40">
        {movement.note}
      </Table.Cell>
    </Table.Row>
  );
}
