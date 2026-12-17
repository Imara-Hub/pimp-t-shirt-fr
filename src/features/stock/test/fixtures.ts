import type { Variant } from '../stock';

const PRODUCT = { __typename: 'Product' as const, id: 'p-1', name: 'Classic round neck', code: 'RN1', price: 15_000 };

/** A variant as the server sends it; 10 on hand, none held, not low. */
export function variant(overrides: Partial<Variant> = {}): Variant & { __typename: 'Variant' } {
  return {
    __typename: 'Variant',
    id: 'v-black-m',
    colour: 'Black',
    size: 'M',
    sku: 'RN1-BLACK-M',
    onHand: 10,
    reserved: 0,
    available: 10,
    low: false,
    product: PRODUCT,
    ...overrides,
  };
}
