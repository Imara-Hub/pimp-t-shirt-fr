import { z } from 'zod';
import { nameSchema } from './name';
import { wholeNumber } from './number';
import type { ProductType, Size } from '@/gql/graphql';

export const PRODUCT_TYPES = ['ROUND_NECK', 'POLO', 'V_NECK', 'OVERSIZED'] as const satisfies readonly ProductType[];

/** Shirt sizes, smallest first. */
export const SIZES = ['S', 'M', 'L', 'XL', 'XXL', 'XXXL'] as const satisfies readonly Size[];

/** Same limit as the backend. */
export const MAX_COLOURS = 30;

/** The grey a colour starts with until one is picked. */
export const DEFAULT_HEX = '#9E9E9E';

/** How colours are matched, as on the backend: "Navy blue" = "navy-blue". */
export function colourKey(name: string): string {
  return name
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const colourRowSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Enter the colour')
    .max(30, 'Colour must be at most 30 characters')
    .refine((name) => colourKey(name) !== '', 'Enter the colour'),
  hex: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Pick a colour'),
});

/** `other`: chosen as "Other colour…" (typed name, swatch picked by hand) rather than from the list. */
export type ColourRow = z.input<typeof colourRowSchema> & { other?: boolean };

export const coloursSchema = z
  .array(colourRowSchema)
  .min(1, 'Add at least one colour')
  .max(MAX_COLOURS, `At most ${MAX_COLOURS} colours`)
  .refine((rows) => new Set(rows.map((row) => colourKey(row.name))).size === rows.length, 'List each colour only once');

export const productSchema = z.object({
  name: nameSchema('Enter a name'),
  type: z.enum(PRODUCT_TYPES),
  categoryId: z.string().min(1, 'Choose a category'),
  colours: coloursSchema,
  price: wholeNumber('Enter the selling price'),
  cost: wholeNumber('Enter the cost'),
  lowStockLevel: wholeNumber('Enter the low-stock level'),
});

export type ProductValues = z.input<typeof productSchema>;


export const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Enter a name')
    .max(40, 'Name must be at most 40 characters'),
});

export type CategoryValues = z.input<typeof categorySchema>;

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
