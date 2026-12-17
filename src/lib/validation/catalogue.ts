import { z } from 'zod';
import { nameSchema } from './name';
import type { PrintSize, ProductType, Size } from '@/gql/graphql';

export const PRODUCT_TYPES = ['ROUND_NECK', 'POLO', 'V_NECK'] as const satisfies readonly ProductType[];

export const PRODUCT_TYPE_LABELS: Record<ProductType, string> = {
  ROUND_NECK: 'Round neck',
  POLO: 'Polo',
  V_NECK: 'V-neck',
};

export const PRODUCT_TYPE_OPTIONS = PRODUCT_TYPES.map((type) => ({ value: type, label: PRODUCT_TYPE_LABELS[type] }));

/** Shirt sizes, smallest first. */
export const SIZES = ['S', 'M', 'L', 'XL', 'XXL', 'XXXL'] as const satisfies readonly Size[];

export const PRINT_SIZES = ['A6', 'A5', 'A4', 'A3'] as const satisfies readonly PrintSize[];

/** A print goes on one side, or on the front and the back. */
export const PRINT_SIDES = [1, 2] as const;

export function sidesLabel(sides: number): string {
  return sides === 1 ? '1 side' : 'Front and back';
}

/** The saved price for one print size and number of sides, if there is one. */
export function findPrintPrice<P extends { printSize: PrintSize; sides: number }>(
  prices: readonly P[] | undefined,
  printSize: PrintSize,
  sides: number,
): P | undefined {
  return prices?.find((price) => price.printSize === printSize && price.sides === sides);
}

/** Digits typed in a money or count box (thousands separators already removed) → a whole number. */
export function wholeNumber(missing: string) {
  return z
    .string()
    .min(1, missing)
    .transform(Number)
    .refine((value) => Number.isSafeInteger(value), 'That number is too large');
}

export const productSchema = z.object({
  name: nameSchema('Enter a name'),
  type: z.enum(PRODUCT_TYPES),
  price: wholeNumber('Enter the selling price'),
  cost: wholeNumber('Enter the cost'),
  lowStockLevel: wholeNumber('Enter the low-stock level'),
});

export type ProductValues = z.input<typeof productSchema>;

export const printPriceSchema = z.object({
  price: wholeNumber('Enter the price'),
  cost: wholeNumber('Enter the cost'),
});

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
