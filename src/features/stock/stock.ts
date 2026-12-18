import type { Size, VariantFieldsFragment } from '@/gql/graphql';

export type Variant = VariantFieldsFragment;

/** "Classic round neck · Navy blue · M". */
export function variantLabel(variant: Variant): string {
  return `${variant.product.name} · ${variant.colour} · ${variant.size}`;
}

export interface ColourRow {
  colour: string;
  sizes: Partial<Record<Size, Variant>>;
}

export interface ProductStock {
  product: Variant['product'];
  colours: ColourRow[];
}

/** Variants (already sorted by the server) as one grid per product: a row per colour, a cell per size. */
export function groupStock(variants: readonly Variant[]): ProductStock[] {
  const products = new Map<string, ProductStock>();
  for (const variant of variants) {
    let group = products.get(variant.product.id);
    if (!group) {
      group = { product: variant.product, colours: [] };
      products.set(variant.product.id, group);
    }
    let row = group.colours.find((candidate) => candidate.colour === variant.colour);
    if (!row) {
      row = { colour: variant.colour, sizes: {} };
      group.colours.push(row);
    }
    row.sizes[variant.size] = variant;
  }
  return [...products.values()];
}

/** How a count looks: out, low, or fine. */
export function stockLevel(variant: Variant): 'out' | 'low' | 'ok' {
  if (variant.available <= 0) return 'out';
  return variant.low ? 'low' : 'ok';
}
