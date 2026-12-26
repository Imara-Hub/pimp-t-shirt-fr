import { describe, expect, it } from 'vitest';
import { readProductList } from '../import-products';

const context = {
  categories: [
    { id: 'c-1', name: 'Plain', active: true },
    { id: 'c-2', name: 'Old', active: false },
  ],
  existingNames: ['Classic round neck'],
};
const HEAD = ['Name', 'Type', 'Category', 'Colours', 'Price', 'Cost', 'Low stock level'];

describe('readProductList', () => {
  it('turns each row into a product, colours with their swatches, and marks names already in the POS', () => {
    const { rows, missing } = readProductList(
      [
        HEAD,
        ['Club polo', 'Polo', 'plain', 'White, navy-blue, Camouflage', '25,000', '14000', ''],
        ['  classic ROUND neck ', 'Round neck', 'Plain', 'Black', '1', '1', '2'],
      ],
      context,
    );
    expect(missing).toEqual([]);
    expect(rows[0]).toMatchObject({
      row: 2,
      existing: false,
      problems: [],
      input: {
        name: 'Club polo',
        type: 'POLO',
        categoryId: 'c-1',
        colours: [
          { name: 'White', hex: '#FFFFFF' },
          { name: 'Navy blue', hex: '#1F2A44' },
          { name: 'Camouflage', hex: '#9E9E9E' },
        ],
        price: 25000,
        cost: 14000,
        lowStockLevel: 5,
      },
    });
    expect(rows[1]).toMatchObject({ row: 3, existing: true });
  });

  it('reads Swahili headings and type names', () => {
    const { rows } = readProductList(
      [['Jina', 'Aina', 'Kundi', 'Rangi', 'Bei', 'Gharama'], ['Fulana', 'Shingo ya duara', 'Plain', 'Nyeusi', '15000', '8000']],
      context,
    );
    expect(rows[0]?.input).toMatchObject({ type: 'ROUND_NECK', colours: [{ name: 'Nyeusi' }] });
  });

  it('says what is wrong with each row', () => {
    const { rows } = readProductList(
      [
        HEAD,
        ['Tee', 'Tank top', 'Nowhere', '', 'abc', '', 'x'],
        ['Tee', 'Polo', 'Old', 'Red, red', '1', '1', ''],
      ],
      context,
    );
    expect(rows[0]?.problems.map((p) => p.key)).toEqual([
      'import.badType',
      'import.unknownCategory',
      'import.noColours',
      'import.badPrice',
      'import.noCost',
      'import.badLowStock',
    ]);
    expect(rows[1]?.problems.map((p) => p.key)).toEqual(['import.nameTwice', 'import.categoryOff', 'import.colourTwice']);
    expect(rows.every((row) => row.input === null)).toBe(true);
  });

  it('lists the columns the file is missing', () => {
    expect(readProductList([['Name', 'Price'], ['Tee', '1']], context).missing).toEqual(['Type', 'Category', 'Colours', 'Cost']);
  });
});
