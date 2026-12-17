'use client';

import { useMutation } from '@apollo/client/react';
import { Badge, HStack, SimpleGrid, Text } from '@chakra-ui/react';
import { useState } from 'react';
import { FormDialog } from '@/components/form-dialog';
import { CountField, MoneyField, SelectField, TextField } from '@/components/form/fields';
import type { ProductsQuery, ProductType } from '@/gql/graphql';
import { useFormErrors } from '@/lib/forms/use-form-errors';
import { PRODUCT_TYPE_LABELS, PRODUCT_TYPE_OPTIONS, productSchema, type ProductValues } from '@/lib/validation/catalogue';
import { CreateProductDocument, ProductsDocument, UpdateProductDocument } from './documents';

export type Product = ProductsQuery['products'][number];

const FIELDS = ['name', 'type', 'price', 'cost', 'lowStockLevel'] as const;

/** Adds a product, or edits `product` when given. The type is fixed once created, as the code comes from it. */
export function ProductDialog({ product, onClose }: { product?: Product; onClose: () => void }) {
  const [values, setValues] = useState<ProductValues>({
    name: product?.name ?? '',
    type: product?.type ?? 'ROUND_NECK',
    price: product ? String(product.price) : '',
    cost: product?.cost != null ? String(product.cost) : '',
    lowStockLevel: product ? String(product.lowStockLevel) : '',
  });
  const errors = useFormErrors(FIELDS);
  const [createProduct, creating] = useMutation(CreateProductDocument, { refetchQueries: [ProductsDocument] });
  const [updateProduct, updating] = useMutation(UpdateProductDocument, { refetchQueries: [ProductsDocument] });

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
    if (saved) onClose();
  }

  return (
    <FormDialog
      open
      onClose={onClose}
      title={product ? `Edit ${product.name}` : 'Add product'}
      description="One price for every size and colour. Colours are added when stock arrives."
      submitLabel={product ? 'Save changes' : 'Add product'}
      loading={creating.loading || updating.loading}
      formError={errors.formError}
      onSubmit={submit}
    >
      <TextField
        label="Name"
        name="name"
        placeholder="e.g. Classic round neck"
        value={values.name}
        onChange={set('name')}
        error={errors.fieldErrors.name}
      />
      {product ? (
        <HStack gap="2">
          <Text fontWeight="semibold">Type</Text>
          <Text color="fg.muted">{PRODUCT_TYPE_LABELS[product.type]}</Text>
          <Badge variant="outline">{product.code}</Badge>
        </HStack>
      ) : (
        <SelectField<ProductType>
          label="Type"
          value={values.type}
          options={PRODUCT_TYPE_OPTIONS}
          onChange={set('type')}
          error={errors.fieldErrors.type}
        />
      )}
      <SimpleGrid columns={{ base: 1, sm: 2 }} gap="5">
        <MoneyField label="Selling price" value={values.price} onChange={set('price')} error={errors.fieldErrors.price} />
        <MoneyField
          label="Cost"
          helper="What one shirt costs you"
          value={values.cost}
          onChange={set('cost')}
          error={errors.fieldErrors.cost}
        />
      </SimpleGrid>
      <CountField
        label="Low-stock level"
        helper="Warn when stock of a size and colour drops to this"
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

  async function submit() {
    if (await errors.attempt(() => updateProduct({ variables: { id: product.id, input: { active: false } } }))) onClose();
  }

  return (
    <FormDialog
      open
      onClose={onClose}
      title={`Stop selling ${product.name}?`}
      submitLabel="Deactivate"
      danger
      loading={loading}
      formError={errors.formError}
      onSubmit={submit}
    >
      <Text color="fg.muted">
        It disappears from the till. Past orders keep it, and you can reactivate it later.
      </Text>
    </FormDialog>
  );
}
