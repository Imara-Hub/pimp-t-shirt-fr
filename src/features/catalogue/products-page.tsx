'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import {
  Badge,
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
  Text,
} from '@chakra-ui/react';
import { Pencil, Plus, PowerOff, RotateCcw, Search, Shirt } from 'lucide-react';
import { useDeferredValue, useState } from 'react';
import { ErrorAlert } from '@/components/error-alert';
import { FilterSelect } from '@/components/filter-select';
import { PageHeader } from '@/components/page-header';
import type { ProductType } from '@/gql/graphql';
import { readGraphQLError } from '@/lib/graphql/errors';
import { formatMoney } from '@/lib/money';
import { PRODUCT_TYPE_LABELS, PRODUCT_TYPE_OPTIONS as TYPE_OPTIONS } from '@/lib/validation/catalogue';
import { ProductsDocument, UpdateProductDocument } from './documents';
import { DeactivateProductDialog, ProductDialog, type Product } from './product-dialogs';

type OpenDialog = { kind: 'add' } | { kind: 'edit' | 'deactivate'; product: Product } | null;

export function ProductsPage() {
  const [search, setSearch] = useState('');
  const [type, setType] = useState<ProductType | ''>('');
  const [includeInactive, setIncludeInactive] = useState(false);
  const deferredSearch = useDeferredValue(search.trim());
  const { data, error } = useQuery(ProductsDocument, {
    variables: { search: deferredSearch || null, type: type || null, includeInactive },
  });
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [updateProduct] = useMutation(UpdateProductDocument, { refetchQueries: [ProductsDocument] });

  async function reactivate(product: Product) {
    setActionError(null);
    try {
      await updateProduct({ variables: { id: product.id, input: { active: true } } });
    } catch (failure) {
      setActionError(readGraphQLError(failure).message);
    }
  }

  const close = () => setDialog(null);
  const filtered = Boolean(deferredSearch || type);

  return (
    <>
      <PageHeader
        title="Products"
        description="The plain t-shirts you sell. Each one has one price for every size and colour."
        action={
          <Button onClick={() => setDialog({ kind: 'add' })} fontWeight="bold">
            <Plus />
            Add product
          </Button>
        }
      />

      <Flex direction={{ base: 'column', md: 'row' }} gap="3" marginBottom="4" alignItems={{ md: 'center' }}>
        <InputGroup startElement={<Search size={18} />} flex="1">
          <Input
            variant="subtle"
            background="bg"
            placeholder="Search by name or code"
            aria-label="Search products"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </InputGroup>
        <FilterSelect
          label="Type"
          allLabel="All types"
          value={type}
          options={TYPE_OPTIONS}
          onChange={setType}
          width={{ base: 'full', md: '48' }}
        />
        <Switch.Root checked={includeInactive} onCheckedChange={(details) => setIncludeInactive(details.checked)}>
          <Switch.HiddenInput />
          <Switch.Control />
          <Switch.Label whiteSpace="nowrap">Show inactive</Switch.Label>
        </Switch.Root>
      </Flex>

      <ErrorAlert message={actionError ?? (error ? readGraphQLError(error).message : null)} marginBottom="4" />

      <Card.Root borderRadius="2xl" borderWidth="0">
        {data && data.products.length === 0 ? (
          <EmptyState.Root>
            <EmptyState.Content>
              <EmptyState.Indicator>
                <Shirt />
              </EmptyState.Indicator>
              <EmptyState.Title>{filtered ? 'No products match' : 'No products yet'}</EmptyState.Title>
              <EmptyState.Description>
                {filtered ? 'Try another search or type.' : 'Add your first t-shirt to start selling.'}
              </EmptyState.Description>
            </EmptyState.Content>
          </EmptyState.Root>
        ) : (
          <Stack gap="0" separator={<Box borderBottomWidth="1px" borderColor="border.muted" />}>
            {data
              ? data.products.map((product) => (
                  <ProductRow
                    key={product.id}
                    product={product}
                    onEdit={() => setDialog({ kind: 'edit', product })}
                    onDeactivate={() => setDialog({ kind: 'deactivate', product })}
                    onReactivate={() => void reactivate(product)}
                  />
                ))
              : !error &&
                Array.from({ length: 3 }, (_, index) => (
                  <Box key={index} padding="5">
                    <Skeleton height="10" />
                  </Box>
                ))}
          </Stack>
        )}
      </Card.Root>

      {dialog?.kind === 'add' && <ProductDialog onClose={close} />}
      {dialog?.kind === 'edit' && <ProductDialog product={dialog.product} onClose={close} />}
      {dialog?.kind === 'deactivate' && <DeactivateProductDialog product={dialog.product} onClose={close} />}
    </>
  );
}

interface ProductRowProps {
  product: Product;
  onEdit: () => void;
  onDeactivate: () => void;
  onReactivate: () => void;
}

function ProductRow({ product, onEdit, onDeactivate, onReactivate }: ProductRowProps) {
  return (
    <Flex
      data-testid="product-row"
      direction={{ base: 'column', md: 'row' }}
      alignItems={{ base: 'stretch', md: 'center' }}
      justifyContent="space-between"
      gap="3"
      paddingX={{ base: '4', md: '6' }}
      paddingY="4"
      opacity={product.active ? 1 : 0.6}
    >
      <Box minWidth="0">
        <HStack gap="2" flexWrap="wrap">
          <Text fontWeight="semibold">{product.name}</Text>
          <Badge variant="outline">{product.code}</Badge>
          {!product.active && (
            <Badge variant="subtle" colorPalette="red">
              Inactive
            </Badge>
          )}
        </HStack>
        <Text fontSize="sm" color="fg.muted">
          {PRODUCT_TYPE_LABELS[product.type]} · Low stock at {product.lowStockLevel}
        </Text>
      </Box>

      <HStack gap={{ base: '4', md: '6' }} flexWrap="wrap" justifyContent={{ base: 'flex-start', md: 'flex-end' }}>
        <Box textAlign={{ md: 'right' }}>
          <Text fontWeight="bold">{formatMoney(product.price)}</Text>
          {product.cost != null && (
            <Text fontSize="sm" color="fg.muted">
              Cost {formatMoney(product.cost)}
            </Text>
          )}
        </Box>
        <HStack gap="1">
          <Button size="xs" variant="ghost" onClick={onEdit} aria-label={`Edit ${product.name}`}>
            <Pencil />
            Edit
          </Button>
          {product.active ? (
            <Button
              size="xs"
              variant="ghost"
              colorPalette="red"
              onClick={onDeactivate}
              aria-label={`Deactivate ${product.name}`}
            >
              <PowerOff />
              Deactivate
            </Button>
          ) : (
            <Button size="xs" variant="ghost" onClick={onReactivate} aria-label={`Reactivate ${product.name}`}>
              <RotateCcw />
              Reactivate
            </Button>
          )}
        </HStack>
      </HStack>
    </Flex>
  );
}
