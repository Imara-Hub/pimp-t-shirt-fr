'use client';

import { useQuery } from '@apollo/client/react';
import { Box, Button, Card, Flex, HStack, Skeleton, Stack, Table, Text } from '@chakra-ui/react';
import { PackagePlus, PackageX, Printer, TriangleAlert, Warehouse } from 'lucide-react';
import { useState } from 'react';
import { EmptyNotice } from '@/components/empty-notice';
import { ErrorAlert } from '@/components/error-alert';
import { LabeledSwitch } from '@/components/labeled-switch';
import { StatRow } from '@/components/stat-row';
import { StatTile } from '@/components/stat-tile';
import { PageHeader } from '@/components/page-header';
import { SearchBox } from '@/components/search-box';
import { MeDocument } from '@/features/auth/documents';
import { isManager } from '@/lib/access';
import { readGraphQLError } from '@/lib/graphql/errors';
import { formatAmount } from '@/lib/money';
import { useT } from '@/lib/i18n/i18n';
import { useDebouncedValue } from '@/lib/use-debounced-value';
import { SIZES } from '@/lib/validation/catalogue';
import { StockDocument } from './documents';
import { AdjustStockDialog, ReceiveStockDialog } from './stock-dialogs';
import { groupStock, stockLevel, type ProductStock, type Variant } from './stock';

type OpenDialog = { kind: 'receive'; productId?: string } | { kind: 'adjust'; variantId: string } | null;

const LEVEL_STYLE = {
  out: { background: 'red.subtle', color: 'red.fg' },
  low: { background: 'orange.subtle', color: 'orange.fg' },
  ok: { background: 'transparent', color: 'fg' },
} as const;

export function StockPage() {
  const role = useQuery(MeDocument).data?.me.role;
  const canChange = role !== undefined && isManager(role);
  const [search, setSearch] = useState('');
  const [lowOnly, setLowOnly] = useState(false);
  const settledSearch = useDebouncedValue(search.trim());
  const { data, error } = useQuery(StockDocument, {
    variables: { productId: null, search: settledSearch || null },
    fetchPolicy: 'cache-and-network',
  });
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const t = useT();

  const variants = data?.stock.filter((variant) => !lowOnly || stockLevel(variant) !== 'ok');
  const groups = variants && groupStock(variants);
  const filtered = Boolean(settledSearch) || lowOnly;
  // Looked up on every render, so a refresh while the dialog is open updates the count it works from.
  const adjusting = dialog?.kind === 'adjust' ? data?.stock.find((variant) => variant.id === dialog.variantId) : undefined;

  return (
    <>
      <PageHeader
        title={t('nav.stock')}
        description={t('stock.description')}
        action={
          canChange && (
            <Button onClick={() => setDialog({ kind: 'receive' })} fontWeight="bold">
              <PackagePlus />
              {t('stock.receive')}
            </Button>
          )
        }
      />

      <StockFigures />

      <Flex direction={{ base: 'column', md: 'row' }} gap="3" marginBottom="4" alignItems={{ md: 'center' }}>
        <SearchBox label={t('stock.search')} placeholder={t('stock.searchPlaceholder')} value={search} onChange={setSearch} flex="1" />
        <LabeledSwitch label={t('stock.lowOnly')} checked={lowOnly} onChange={setLowOnly} />
      </Flex>

      <ErrorAlert message={error ? readGraphQLError(error).message : null} marginBottom="4" />

      {!groups ? (
        !error && <Skeleton height="40" borderRadius="xl" />
      ) : groups.length === 0 ? (
        <Card.Root borderRadius="xl" borderColor="border.muted" boxShadow="xs">
          <EmptyNotice
            icon={Warehouse}
            title={filtered ? t('stock.noMatch') : t('stock.empty')}
            description={
              filtered
                ? lowOnly && !settledSearch
                  ? t('stock.allAbove')
                  : t('stock.tryAnother')
                : canChange
                  ? t('stock.receiveFirst')
                  : t('stock.appearsHere')
            }
          />
        </Card.Root>
      ) : (
        <Stack gap="5">
          {groups.map((group) => (
            <ProductGrid
              key={group.product.id}
              group={group}
              onReceive={canChange ? () => setDialog({ kind: 'receive', productId: group.product.id }) : undefined}
              onAdjust={canChange ? (variant) => setDialog({ kind: 'adjust', variantId: variant.id }) : undefined}
            />
          ))}
        </Stack>
      )}

      {dialog?.kind === 'receive' && (
        <ReceiveStockDialog {...(dialog.productId ? { productId: dialog.productId } : {})} onClose={() => setDialog(null)} />
      )}
      {adjusting && <AdjustStockDialog variant={adjusting} onClose={() => setDialog(null)} />}
    </>
  );
}

interface ProductGridProps {
  group: ProductStock;
  /** Missing for roles that cannot change stock. */
  onReceive: (() => void) | undefined;
  onAdjust: ((variant: Variant) => void) | undefined;
}

/** One product: a row per colour, a column per size. */
function ProductGrid({ group, onReceive, onAdjust }: ProductGridProps) {
  const t = useT();
  return (
    <Card.Root borderRadius="xl" borderColor="border.muted" boxShadow="xs" data-testid="stock-product">
      <Card.Header flexDirection="row" alignItems="center" justifyContent="space-between" gap="3" paddingBottom="2">
        <HStack gap="2" minWidth="0">
          <Text fontWeight="bold" truncate>
            {group.product.name}
          </Text>
          <Text fontSize="sm" color="fg.muted">
            {group.product.code}
          </Text>
        </HStack>
        {onReceive && (
          <Button size="xs" variant="outline" onClick={onReceive} aria-label={t('stock.receiveProduct', { name: group.product.name })}>
            <PackagePlus />
            {t('stock.receiveShort')}
          </Button>
        )}
      </Card.Header>
      <Card.Body paddingTop="0" paddingX={{ base: '2', md: '4' }}>
        <Table.ScrollArea>
          <Table.Root size="sm" variant="line">
            <Table.Header>
              <Table.Row>
                <Table.ColumnHeader paddingLeft="2">{t('stock.colour')}</Table.ColumnHeader>
                {SIZES.map((size) => (
                  <Table.ColumnHeader key={size} textAlign="center" minWidth={{ base: '9', md: '12' }} paddingX="1">
                    {size}
                  </Table.ColumnHeader>
                ))}
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {group.colours.map((row) => (
                <Table.Row key={row.colour}>
                  <Table.Cell fontWeight="medium" paddingLeft="2">
                    {row.colour}
                  </Table.Cell>
                  {SIZES.map((size) => {
                    const variant = row.sizes[size];
                    return (
                      <Table.Cell key={size} textAlign="center" padding="1">
                        {variant ? <StockCell variant={variant} onAdjust={onAdjust} /> : <Text color="fg.subtle">—</Text>}
                      </Table.Cell>
                    );
                  })}
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Root>
        </Table.ScrollArea>
      </Card.Body>
    </Card.Root>
  );
}

/** Available count, tinted orange when low and red when out; "+N held" under it when some are reserved. */
function StockCell({ variant, onAdjust }: { variant: Variant; onAdjust: ((variant: Variant) => void) | undefined }) {
  const level = stockLevel(variant);
  const t = useT();
  const content = (
    <Stack gap="0" alignItems="center">
      <Text fontWeight="bold">{formatAmount(variant.available)}</Text>
      {variant.reserved > 0 && (
        <Text fontSize="2xs" color="fg.muted" whiteSpace="nowrap">
          {t('stock.held', { count: formatAmount(variant.reserved) })}
        </Text>
      )}
    </Stack>
  );
  const label = `${t('stock.cellLabel', { sku: variant.sku, count: variant.available })}${level === 'ok' ? '' : `, ${t(`stock.level.${level}`)}`}`;
  const style = { ...LEVEL_STYLE[level], borderRadius: 'lg', paddingY: '1.5', paddingX: '1', width: 'full', minWidth: { base: '9', md: '12' } } as const;

  return onAdjust ? (
    <Button variant="ghost" height="auto" {...style} onClick={() => onAdjust(variant)} aria-label={t('stock.correctLabel', { label })}>
      {content}
    </Button>
  ) : (
    <Box {...style} title={label}>
      {content}
    </Box>
  );
}

/** The whole shelf, whatever the search: shirts on it, those held for print orders, and sizes running low or sold out. */
function StockFigures() {
  const t = useT();
  // The same request as the list before anything is searched, so it is fetched once.
  const { data } = useQuery(StockDocument, { variables: { productId: null, search: null }, fetchPolicy: 'cache-and-network' });
  const all = data?.stock;
  const total = (pick: (variant: Variant) => number) => all && String(all.reduce((sum, variant) => sum + pick(variant), 0));
  const sizes = (level: 'low' | 'out') => all && String(all.filter((variant) => stockLevel(variant) === level).length);
  return (
    <StatRow>
      <StatTile icon={Warehouse} label={t('stockTiles.onShelf')} value={total((variant) => variant.onHand)} hint={t('stockTiles.onShelfHint')} />
      <StatTile accent="purple" icon={Printer} label={t('stockTiles.held')} value={total((variant) => variant.reserved)} hint={t('stockTiles.heldHint')} />
      <StatTile accent="orange" icon={TriangleAlert} label={t('stockTiles.low')} value={sizes('low')} hint={t('stockTiles.lowHint')} />
      <StatTile accent="red" icon={PackageX} label={t('stockTiles.out')} value={sizes('out')} hint={t('stockTiles.outHint')} />
    </StatRow>
  );
}
