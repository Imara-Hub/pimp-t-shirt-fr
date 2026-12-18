'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import { Badge, Button, Flex, HStack, Table } from '@chakra-ui/react';
import { Pencil, Plus, PowerOff, RotateCcw, Shirt } from 'lucide-react';
import { useState } from 'react';
import { DataTable, FullWidthRow, LoadingRows, NoWrapCell } from '@/components/data-table';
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

      <DataTable
        columns={[
          { label: t('common.name') },
          { label: t('col.code') },
          { label: t('col.type') },
          { label: t('col.price'), numeric: true },
          { label: t('col.cost'), numeric: true },
          { label: t('reports.profit'), numeric: true },
          { label: t('col.lowAt'), numeric: true },
          { label: t('common.status') },
          { label: '' },
        ]}
      >
        {data ? (
          data.products.length === 0 ? (
            <FullWidthRow>
              <EmptyNotice
                icon={Shirt}
                title={filtered ? t('products.noMatch') : t('products.empty')}
                description={filtered ? t('products.tryAnother') : t('products.addFirst')}
              />
            </FullWidthRow>
          ) : (
            data.products.map((product) => (
              <ProductRow
                key={product.id}
                product={product}
                onEdit={() => setDialog({ kind: 'edit', product })}
                onDeactivate={() => setDialog({ kind: 'deactivate', product })}
                onReactivate={() => void reactivate(product)}
              />
            ))
          )
        ) : (
          !error && <LoadingRows />
        )}
      </DataTable>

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
    <Table.Row data-testid="product-row" opacity={product.active ? 1 : 0.6}>
      <Table.Cell fontWeight="semibold">{product.name}</Table.Cell>
      <Table.Cell>
        <Badge variant="outline">{product.code}</Badge>
      </Table.Cell>
      <Table.Cell>{t(`productType.${product.type}`)}</Table.Cell>
      <NoWrapCell textAlign="end" fontWeight="bold">
        {formatMoney(product.price)}
      </NoWrapCell>
      <NoWrapCell textAlign="end">{product.cost != null && formatMoney(product.cost)}</NoWrapCell>
      <NoWrapCell textAlign="end">{product.cost != null && formatMoney(product.price - product.cost)}</NoWrapCell>
      <NoWrapCell textAlign="end">{product.lowStockLevel}</NoWrapCell>
      <Table.Cell>
        <Badge variant="subtle" colorPalette={product.active ? 'green' : 'red'}>
          {product.active ? t('common.active') : t('common.inactive')}
        </Badge>
      </Table.Cell>
      <Table.Cell>
        <HStack gap="1" justifyContent="flex-end">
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
      </Table.Cell>
    </Table.Row>
  );
}
