import { z } from 'zod';
import { nameSchema } from './name';
import { wholeNumber } from './number';
import type { ProductType, Size } from '@/gql/graphql';

export const PRODUCT_TYPES = ['ROUND_NECK', 'POLO', 'V_NECK'] as const satisfies readonly ProductType[];

export const PRODUCT_TYPE_LABELS: Record<ProductType, string> = {
  ROUND_NECK: 'Round neck',
  POLO: 'Polo',
  V_NECK: 'V-neck',
};

export const PRODUCT_TYPE_OPTIONS = PRODUCT_TYPES.map((type) => ({ value: type, label: PRODUCT_TYPE_LABELS[type] }));

/** Shirt sizes, smallest first. */
export const SIZES = ['S', 'M', 'L', 'XL', 'XXL', 'XXXL'] as const satisfies readonly Size[];

export const productSchema = z.object({
  name: nameSchema('Enter a name'),
  type: z.enum(PRODUCT_TYPES),
  price: wholeNumber('Enter the selling price'),
  cost: wholeNumber('Enter the cost'),
  lowStockLevel: wholeNumber('Enter the low-stock level'),
});

export type ProductValues = z.input<typeof productSchema>;


export const feesSchema = z.object({
  designFee: wholeNumber('Enter the design fee'),
  rushFee: wholeNumber('Enter the rush fee'),
});

/** "Classic round neck (RN1)": how a product is named in pickers and logs. */
export function productLabel(product: { name: string; code: string }): string {
  return `${product.name} (${product.code})`;
}

/** Products as choices for a select. */
export function productOptions(products: readonly { id: string; name: string; code: string }[]) {
  return products.map((product) => ({ value: product.id, label: productLabel(product) }));
}
