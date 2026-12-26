'use client';

import { colourHex } from '@/lib/colours';
import { useMutation, useQuery } from '@apollo/client/react';
import { Badge, HStack, SimpleGrid, Stack, Text } from '@chakra-ui/react';
import { useState } from 'react';
import { FormDialog } from '@/components/form-dialog';
import { CountField, MoneyField, SelectField, TextField } from '@/components/form/fields';
import type { ProductsQuery, ProductType } from '@/gql/graphql';
import { useFormErrors } from '@/lib/forms/use-form-errors';
import { useT } from '@/lib/i18n/i18n';
import {
  DEFAULT_HEX,
  PRODUCT_TYPES,
  productSchema,
  type ProductValues,
} from '@/lib/validation/catalogue';
import { ColoursField } from './colours-field';
import { CategoriesDocument, CreateProductDocument, ProductsDocument, UpdateProductDocument } from './documents';
import { notifySaved } from '@/components/toaster';

export type Product = ProductsQuery['products'][number];

const FIELDS = ['name', 'type', 'categoryId', 'colours', 'price', 'cost', 'lowStockLevel'] as const;

/** Adds a product, or edits `product` when given. The type is fixed once created, as the code comes from it. */
export function ProductDialog({ product, onClose }: { product?: Product; onClose: () => void }) {
  const [values, setValues] = useState<ProductValues>({
    name: product?.name ?? '',
    type: product?.type ?? 'ROUND_NECK',
    categoryId: product?.category.id ?? '',
    // A colour first typed on a delivery has no picked colour yet: it starts grey.
    colours: product
      ? product.colours.map((colour) => ({ name: colour.name, hex: colourHex(colour.name, colour.hex) ?? DEFAULT_HEX }))
      : [{ name: '', hex: DEFAULT_HEX }],
    price: product ? String(product.price) : '',
    cost: product?.cost != null ? String(product.cost) : '',
    lowStockLevel: product ? String(product.lowStockLevel) : '',
  });
  const errors = useFormErrors(FIELDS);
  const [createProduct, creating] = useMutation(CreateProductDocument, { refetchQueries: [ProductsDocument] });
  const [updateProduct, updating] = useMutation(UpdateProductDocument, { refetchQueries: [ProductsDocument] });
  const t = useT();
  // Active categories, plus the product's own if it was switched off since (it stays in it).
  const active = useQuery(CategoriesDocument, { fetchPolicy: 'cache-and-network' }).data?.categories;
  const categories =
    active && product && !active.some((c) => c.id === product.category.id) ? [...active, product.category] : active;

  const set = <K extends keyof ProductValues>(key: K) => (value: ProductValues[K]) =>
    setValues((current) => ({ ...current, [key]: value }));

  async function submit() {
    const parsed = productSchema.safeParse(values);
    if (!parsed.success) return errors.showInvalid(parsed.error);
    const { type, ...details } = parsed.data;
    const saved = await errors.attempt(() =>
      product
        ? updateProduct({ variables: { id: product.id, input: details } })
        : createProduct({ variables: { input: { ...details, type } } }),
    );
    if (!saved) return;
    notifySaved(t(product ? 'toast.saved' : 'toast.added', { name: details.name }));
    onClose();
  }

  return (
    <FormDialog
      onClose={onClose}
      title={product ? t('common.editName', { name: product.name }) : t('products.add')}
      description={t('products.dialogHint')}
      submitLabel={product ? t('common.saveChanges') : t('products.add')}
      loading={creating.loading || updating.loading}
      formError={errors.formError}
      onSubmit={submit}
    >
      <TextField
        label={t('common.name')}
        name="name"
        placeholder={t('products.nameExample')}
        value={values.name}
        onChange={set('name')}
        error={errors.fieldErrors.name}
      />
      {categories && categories.length === 0 ? (
        <Stack gap="1">
          <Text fontWeight="semibold">{t('products.category')}</Text>
          <Text color="fg.error" fontSize="sm">
            {t('products.noCategories')}
          </Text>
        </Stack>
      ) : (
        <SelectField
          label={t('products.category')}
          value={values.categoryId}
          options={(categories ?? []).map((c) => ({ value: c.id, label: c.name }))}
          onChange={set('categoryId')}
          error={errors.fieldErrors.categoryId}
          placeholder={t('products.chooseCategory')}
        />
      )}
      {product ? (
        <HStack gap="2">
          <Text fontWeight="semibold">{t('products.type')}</Text>
          <Text color="fg.muted">{t(`productType.${product.type}`)}</Text>
          <Badge variant="outline">{product.code}</Badge>
        </HStack>
      ) : (
        <SelectField<ProductType>
          label={t('products.type')}
          value={values.type}
          options={PRODUCT_TYPES.map((value) => ({ value, label: t(`productType.${value}`) }))}
          onChange={set('type')}
          error={errors.fieldErrors.type}
        />
      )}
      <ColoursField value={values.colours} onChange={set('colours')} error={errors.fieldErrors.colours} />
      <SimpleGrid columns={{ base: 1, sm: 2 }} gap="5">
        <MoneyField label={t('products.price')} value={values.price} onChange={set('price')} error={errors.fieldErrors.price} />
        <MoneyField
          label={t('products.costLabel')}
          helper={t('products.costHelp')}
          value={values.cost}
          onChange={set('cost')}
          error={errors.fieldErrors.cost}
        />
      </SimpleGrid>
      <CountField
        label={t('products.lowLevel')}
        helper={t('products.lowLevelHelp')}
        value={values.lowStockLevel}
        onChange={set('lowStockLevel')}
        error={errors.fieldErrors.lowStockLevel}
      />
    </FormDialog>
  );
}

const NO_FIELDS = [] as const;

export function DeactivateProductDialog({ product, onClose }: { product: Product; onClose: () => void }) {
  const errors = useFormErrors(NO_FIELDS);
  const [updateProduct, { loading }] = useMutation(UpdateProductDocument, { refetchQueries: [ProductsDocument] });
  const t = useT();

  async function submit() {
    if (await errors.attempt(() => updateProduct({ variables: { id: product.id, input: { active: false } } }))) {
      notifySaved(t('toast.deactivated', { name: product.name }));
      onClose();
    }
  }

  return (
    <FormDialog
      onClose={onClose}
      title={t('products.stopTitle', { name: product.name })}
      submitLabel={t('common.deactivate')}
      danger
      loading={loading}
      formError={errors.formError}
      onSubmit={submit}
    >
      <Text color="fg.muted">{t('products.stopHint')}</Text>
    </FormDialog>
  );
}
