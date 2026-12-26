'use client';

import { colourHex } from '@/lib/colours';
import { useMutation, useQuery } from '@apollo/client/react';
import { Badge, Button, HStack, Table } from '@chakra-ui/react';
import { FileSpreadsheet, Pencil, Plus, PowerOff, RotateCcw, Shirt, Tags, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import { DataTable, FullWidthRow, LoadingRows, NoWrapCell, RowButton } from '@/components/data-table';
import { EmptyNotice } from '@/components/empty-notice';
import { ErrorAlert } from '@/components/error-alert';
import { FilterSelect } from '@/components/filter-select';
import { LabeledSwitch } from '@/components/labeled-switch';
import { StatRow } from '@/components/stat-row';
import { StatTile } from '@/components/stat-tile';
import { priceMargin } from '@/features/dashboard/summary';
import { PageHeader } from '@/components/page-header';
import { SearchBox } from '@/components/search-box';
import type { ProductType } from '@/gql/graphql';
import { readGraphQLError } from '@/lib/graphql/errors';
import { useDebouncedValue } from '@/lib/use-debounced-value';
import { formatMoney } from '@/lib/money';
import { useT } from '@/lib/i18n/i18n';
import { PRODUCT_TYPES } from '@/lib/validation/catalogue';
import { ProductsDocument, UpdateProductDocument } from './documents';
import { ImportProductsDialog } from './import-products-dialog';
import { CategoriesDialog } from './categories-dialog';
import { ColourDot } from './colours-field';
import { DeactivateProductDialog, ProductDialog, type Product } from './product-dialogs';
import { notifySaved } from '@/components/toaster';

type OpenDialog = { kind: 'add' | 'categories' | 'import' } | { kind: 'edit' | 'deactivate'; product: Product } | null;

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
      notifySaved(t('toast.reactivated', { name: product.name }));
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
          <HStack gap="2">
            <Button variant="outline" onClick={() => setDialog({ kind: 'categories' })}>
              <Tags />
              {t('categories.title')}
            </Button>
            <Button variant="outline" onClick={() => setDialog({ kind: 'import' })}>
              <FileSpreadsheet />
              {t('import.button')}
            </Button>
            <Button onClick={() => setDialog({ kind: 'add' })} fontWeight="bold">
              <Plus />
              {t('products.add')}
            </Button>
          </HStack>
        }
      />

      <ProductFigures />

      <ErrorAlert message={actionError ?? (error ? readGraphQLError(error).message : null)} marginBottom="4" />

      <DataTable
        title={t('table.products')}
        description={t('table.productsNote')}
        toolbar={
          <>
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
          </>
        }
        columns={[
          { label: t('common.name') },
          { label: t('col.code') },
          { label: t('col.type') },
          { label: t('products.category') },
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
      {dialog?.kind === 'categories' && <CategoriesDialog onClose={close} />}
      {dialog?.kind === 'import' && <ImportProductsDialog onClose={close} />}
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
      <Table.Cell fontWeight="semibold">
        {product.name}
        {product.colours.length > 0 && (
          <HStack gap="1" marginTop="1" aria-label={product.colours.map((c) => c.name).join(', ')}>
            {product.colours.map((colour) => (
              <ColourDot key={colour.key} hex={colourHex(colour.name, colour.hex)} size="3" />
            ))}
          </HStack>
        )}
      </Table.Cell>
      <Table.Cell>
        <Badge variant="outline">{product.code}</Badge>
      </Table.Cell>
      <Table.Cell>{t(`productType.${product.type}`)}</Table.Cell>
      <Table.Cell>{product.category.name}</Table.Cell>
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
        <HStack gap="2" justifyContent="flex-end">
          <RowButton onClick={onEdit} aria-label={t('common.editName', { name: product.name })}>
            <Pencil />
            {t('common.edit')}
          </RowButton>
          {product.active ? (
            <RowButton
              danger
              onClick={onDeactivate}
              aria-label={t('common.deactivateName', { name: product.name })}
            >
              <PowerOff />
              {t('common.deactivate')}
            </RowButton>
          ) : (
            <RowButton onClick={onReactivate} aria-label={t('common.reactivateName', { name: product.name })}>
              <RotateCcw />
              {t('common.reactivate')}
            </RowButton>
          )}
        </HStack>
      </Table.Cell>
    </Table.Row>
  );
}

/** The whole catalogue, whatever the filters: shirts on sale, those put away, their average price and margin. */
function ProductFigures() {
  const t = useT();
  const { data } = useQuery(ProductsDocument, { variables: { search: null, type: null, includeInactive: true } });
  const all = data?.products;
  const onSale = all?.filter((product) => product.active);
  const average = (values: number[]) => (values.length === 0 ? 0 : Math.round(values.reduce((sum, value) => sum + value, 0) / values.length));
  const margins = onSale?.flatMap((product) => (product.cost === null ? [] : [priceMargin(product.price, product.cost) ?? 0]));
  return (
    <StatRow>
      <StatTile icon={Shirt} label={t('productTiles.onSale')} value={onSale && String(onSale.length)} hint={t('productTiles.onSaleHint')} />
      <StatTile accent="orange" icon={PowerOff} label={t('productTiles.inactive')} value={all && onSale && String(all.length - onSale.length)} hint={t('productTiles.inactiveHint')} />
      <StatTile
        accent="green"
        icon={Tags}
        label={t('productTiles.averagePrice')}
        value={onSale && formatMoney(average(onSale.map((product) => product.price)))}
        hint={t('productTiles.averagePriceHint')}
      />
      <StatTile accent="purple" icon={TrendingUp} label={t('productTiles.margin')} value={margins && `${average(margins)}%`} hint={t('productTiles.marginHint')} />
    </StatRow>
  );
}
