import { describe, expect, it } from 'vitest';
import { groupStock, stockLevel, variantLabel } from '../stock';
import { variant } from './fixtures';

describe('groupStock', () => {
  it('makes one grid per product, a row per colour and a cell per size, in server order', () => {
    const blackM = variant();
    const blackL = variant({ id: 'v-2', size: 'L', sku: 'RN1-BLACK-L' });
    const whiteS = variant({ id: 'v-3', colour: 'White', size: 'S', sku: 'RN1-WHITE-S' });
    const polo = variant({ id: 'v-4', sku: 'PL1-BLACK-M', product: { id: 'p-2', name: 'Polo', code: 'PL1', price: 20_000 } });

    const groups = groupStock([blackM, blackL, whiteS, polo]);

    expect(groups.map((group) => group.product.code)).toEqual(['RN1', 'PL1']);
    expect(groups[0]?.colours).toEqual([
      { colour: 'Black', sizes: { M: blackM, L: blackL } },
      { colour: 'White', sizes: { S: whiteS } },
    ]);
  });
});

describe('stockLevel', () => {
  it('is out at zero available, low when the server says so, otherwise fine', () => {
    expect(stockLevel(variant({ available: 0, low: true }))).toBe('out');
    expect(stockLevel(variant({ available: 3, low: true }))).toBe('low');
    expect(stockLevel(variant())).toBe('ok');
  });
});

it('names a variant by product, colour and size', () => {
  expect(variantLabel(variant())).toBe('Classic round neck · Black · M');
});
