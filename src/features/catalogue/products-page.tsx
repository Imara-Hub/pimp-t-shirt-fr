'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import { Badge, Box, Button, Card, Flex, HStack, Skeleton, Stack, Text } from '@chakra-ui/react';
import { Pencil, Plus, PowerOff, RotateCcw, Shirt } from 'lucide-react';
import { useState } from 'react';
import { EmptyNotice } from '@/components/empty-notice';
import { ErrorAlert } from '@/components/error-alert';
import { FilterSelect } from '@/components/filter-select';
import { LabeledSwitch } from '@/components/labeled-switch';
import { PageHeader } from '@/components/page-header';
import { SearchBox } from '@/components/search-box';
import type { ProductType } from '@/gql/graphql';
import { readGraphQLError } from '@/lib/graphql/errors';
import { useDebouncedValue } from '@/lib/use-debounced-value';
import { formatMoney } from '@/lib/money';
import { useT } from '@/lib/i18n/i18n';
import { PRODUCT_TYPES } from '@/lib/validation/catalogue';
import { ProductsDocument, UpdateProductDocument } from './documents';
import { DeactivateProductDialog, ProductDialog, type Product } from './product-dialogs';

type OpenDialog = { kind: 'add' } | { kind: 'edit' | 'deactivate'; product: Product } | null;

export function ProductsPage() {
  const [search, setSearch] = useState('');
  const [type, setType] = useState<ProductType | ''>('');
  const [includeInactive, setIncludeInactive] = useState(false);
  const settledSearch = useDebouncedValue(search.trim());
  const { data, error } = useQuery(ProductsDocument, {
    variables: { search: settledSearch || null, type: type || null, includeInactive },
  });
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [updateProduct] = useMutation(UpdateProductDocument, { refetchQueries: [ProductsDocument] });
  const t = useT();

  async function reactivate(product: Product) {
    setActionError(null);
    try {
      await updateProduct({ variables: { id: product.id, input: { active: true } } });
    } catch (failure) {
      setActionError(readGraphQLError(failure).message);
    }
  }

  const close = () => setDialog(null);
  const filtered = Boolean(settledSearch || type);

  return (
    <>
      <PageHeader
        title={t('nav.products')}
        description={t('products.description')}
        action={
          <Button onClick={() => setDialog({ kind: 'add' })} fontWeight="bold">
            <Plus />
            {t('products.add')}
          </Button>
        }
      />

      <Flex direction={{ base: 'column', md: 'row' }} gap="3" marginBottom="4" alignItems={{ md: 'center' }}>
        <SearchBox label={t('products.search')} placeholder={t('products.searchPlaceholder')} value={search} onChange={setSearch} flex="1" />
        <FilterSelect
          label={t('products.type')}
          allLabel={t('products.allTypes')}
          value={type}
          options={PRODUCT_TYPES.map((value) => ({ value, label: t(`productType.${value}`) }))}
          onChange={setType}
          width={{ base: 'full', md: '48' }}
        />
        <LabeledSwitch label={t('products.showInactive')} checked={includeInactive} onChange={setIncludeInactive} />
      </Flex>

      <ErrorAlert message={actionError ?? (error ? readGraphQLError(error).message : null)} marginBottom="4" />

      <Card.Root borderRadius="2xl" borderWidth="0">
        {data && data.products.length === 0 ? (
          <EmptyNotice
            icon={Shirt}
            title={filtered ? t('products.noMatch') : t('products.empty')}
            description={filtered ? t('products.tryAnother') : t('products.addFirst')}
          />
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
  const t = useT();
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
              {t('common.inactive')}
            </Badge>
          )}
        </HStack>
        <Text fontSize="sm" color="fg.muted">
          {t('products.lowAt', { type: t(`productType.${product.type}`), count: product.lowStockLevel })}
        </Text>
      </Box>

      <HStack gap={{ base: '4', md: '6' }} flexWrap="wrap" justifyContent={{ base: 'flex-start', md: 'flex-end' }}>
        <Box textAlign={{ md: 'right' }}>
          <Text fontWeight="bold">{formatMoney(product.price)}</Text>
          {product.cost != null && (
            <Text fontSize="sm" color="fg.muted">
              {t('products.cost', { amount: formatMoney(product.cost) })}
            </Text>
          )}
        </Box>
        <HStack gap="1">
          <Button size="xs" variant="ghost" onClick={onEdit} aria-label={t('common.editName', { name: product.name })}>
            <Pencil />
            {t('common.edit')}
          </Button>
          {product.active ? (
            <Button
              size="xs"
              variant="ghost"
              colorPalette="red"
              onClick={onDeactivate}
              aria-label={t('common.deactivateName', { name: product.name })}
            >
              <PowerOff />
              {t('common.deactivate')}
            </Button>
          ) : (
            <Button size="xs" variant="ghost" onClick={onReactivate} aria-label={t('common.reactivateName', { name: product.name })}>
              <RotateCcw />
              {t('common.reactivate')}
            </Button>
          )}
        </HStack>
      </HStack>
    </Flex>
  );
}
