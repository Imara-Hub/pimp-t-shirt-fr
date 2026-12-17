'use client';

import { useQuery } from '@apollo/client/react';
import {
  Box,
  Button,
  Card,
  EmptyState,
  Flex,
  HStack,
  Input,
  InputGroup,
  Skeleton,
  Stack,
  Switch,
  Table,
  Text,
} from '@chakra-ui/react';
import { PackagePlus, Search, Warehouse } from 'lucide-react';
import { useDeferredValue, useState } from 'react';
import { ErrorAlert } from '@/components/error-alert';
import { PageHeader } from '@/components/page-header';
import { MeDocument } from '@/features/auth/documents';
import { isManager } from '@/lib/access';
import { readGraphQLError } from '@/lib/graphql/errors';
import { formatAmount } from '@/lib/money';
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
  const deferredSearch = useDeferredValue(search.trim());
  const { data, error } = useQuery(StockDocument, {
    variables: { productId: null, search: deferredSearch || null },
    fetchPolicy: 'cache-and-network',
  });
  const [dialog, setDialog] = useState<OpenDialog>(null);

  const variants = data?.stock.filter((variant) => !lowOnly || stockLevel(variant) !== 'ok');
  const groups = variants && groupStock(variants);
  const filtered = Boolean(deferredSearch) || lowOnly;
  // Looked up on every render, so a refresh while the dialog is open updates the count it works from.
  const adjusting = dialog?.kind === 'adjust' ? data?.stock.find((variant) => variant.id === dialog.variantId) : undefined;

  return (
    <>
      <PageHeader
        title="Stock levels"
        description="Shirts available to sell, by colour and size. Held shirts are kept for print orders."
        action={
          canChange && (
            <Button onClick={() => setDialog({ kind: 'receive' })} fontWeight="bold">
              <PackagePlus />
              Receive stock
            </Button>
          )
        }
      />

      <Flex direction={{ base: 'column', md: 'row' }} gap="3" marginBottom="4" alignItems={{ md: 'center' }}>
        <InputGroup startElement={<Search size={18} />} flex="1">
          <Input
            variant="subtle"
            background="bg"
            placeholder="Search by colour or SKU"
            aria-label="Search stock"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </InputGroup>
        <Switch.Root checked={lowOnly} onCheckedChange={(details) => setLowOnly(details.checked)}>
          <Switch.HiddenInput />
          <Switch.Control />
          <Switch.Label whiteSpace="nowrap">Low and out only</Switch.Label>
        </Switch.Root>
      </Flex>

      <ErrorAlert message={error ? readGraphQLError(error).message : null} marginBottom="4" />

      {!groups ? (
        !error && <Skeleton height="40" borderRadius="2xl" />
      ) : groups.length === 0 ? (
        <Card.Root borderRadius="2xl" borderWidth="0">
          <EmptyState.Root>
            <EmptyState.Content>
              <EmptyState.Indicator>
                <Warehouse />
              </EmptyState.Indicator>
              <EmptyState.Title>{filtered ? 'Nothing matches' : 'No stock yet'}</EmptyState.Title>
              <EmptyState.Description>
                {filtered
                  ? lowOnly && !deferredSearch
                    ? 'Every size and colour is above its low-stock level.'
                    : 'Try another search.'
                  : canChange
                    ? 'Receive your first delivery to see it here.'
                    : 'Stock appears here once a delivery is received.'}
              </EmptyState.Description>
            </EmptyState.Content>
          </EmptyState.Root>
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
  return (
    <Card.Root borderRadius="2xl" borderWidth="0" data-testid="stock-product">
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
          <Button size="xs" variant="outline" onClick={onReceive} aria-label={`Receive ${group.product.name}`}>
            <PackagePlus />
            Receive
          </Button>
        )}
      </Card.Header>
      <Card.Body paddingTop="0" paddingX={{ base: '2', md: '4' }}>
        <Table.ScrollArea>
          <Table.Root size="sm" variant="line">
            <Table.Header>
              <Table.Row>
                <Table.ColumnHeader paddingLeft="2">Colour</Table.ColumnHeader>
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
  const content = (
    <Stack gap="0" alignItems="center">
      <Text fontWeight="bold">{formatAmount(variant.available)}</Text>
      {variant.reserved > 0 && (
        <Text fontSize="2xs" color="fg.muted" whiteSpace="nowrap">
          +{formatAmount(variant.reserved)} held
        </Text>
      )}
    </Stack>
  );
  const label = `${variant.sku}: ${variant.available} available${level === 'ok' ? '' : `, ${level}`}`;
  const style = { ...LEVEL_STYLE[level], borderRadius: 'lg', paddingY: '1.5', paddingX: '1', width: 'full', minWidth: { base: '9', md: '12' } } as const;

  return onAdjust ? (
    <Button variant="ghost" height="auto" {...style} onClick={() => onAdjust(variant)} aria-label={`Correct ${label}`}>
      {content}
    </Button>
  ) : (
    <Box {...style} title={label}>
      {content}
    </Box>
  );
}
