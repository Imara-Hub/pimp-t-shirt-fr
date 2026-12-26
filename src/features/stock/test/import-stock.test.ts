import { describe, expect, it } from 'vitest';
import { readStockList, stockTemplate } from '../import-stock';

const PRODUCTS = [
  { id: 'p-1', name: 'Classic round neck', code: 'RN1', colours: [{ name: 'Black', key: 'BLACK', hex: '#111111' }] },
  { id: 'p-2', name: 'Club polo', code: 'PL1', colours: [{ name: 'White', key: 'WHITE', hex: '#FFFFFF' }] },
];
const HEAD = ['Product', 'Product name', 'Colour', 'S', 'M', 'L', 'XL', 'XXL', '3XL'];

describe('readStockList', () => {
  it('groups the rows into one delivery per product, by code or name, skipping blank rows', () => {
    const list = readStockList(
      [
        HEAD,
        ['rn1', '', 'black', '', '10', '', '', '', '2'],
        ['Club polo', '', 'White', '', '', '', '', '', ''],
        ['PL1', '', 'Red', '3', '', '', '', '', ''],
        ['RN1', '', 'Navy blue', '', '', '1', '', '', ''],
      ],
      PRODUCTS,
    );
    expect(list.missing).toEqual([]);
    expect(list.deliveries).toEqual([
      {
        productId: 'p-1',
        colours: [
          { colour: 'Black', hex: null, quantities: [{ size: 'M', quantity: 10 }, { size: 'XXXL', quantity: 2 }] },
          { colour: 'Navy blue', hex: '#1F2A44', quantities: [{ size: 'L', quantity: 1 }] },
        ],
      },
      { productId: 'p-2', colours: [{ colour: 'Red', hex: '#C62828', quantities: [{ size: 'S', quantity: 3 }] }] },
    ]);
    expect(list.rowOf).toEqual([[2, 5], [4]]);
    expect(list.shirts).toBe(16);
    expect(list.rows.map((row) => row.newColour)).toEqual([false, true, true]);
  });

  it('says what is wrong with each row, and sends nothing until it is fixed', () => {
    const list = readStockList(
      [
        HEAD,
        ['XX9', '', 'Black', '1', '', '', '', '', ''],
        ['RN1', '', '', '1', '', '', '', '', ''],
        ['RN1', '', 'White', '1.5', '20000', '', '', '', ''],
        ['RN1', '', 'Black', '1', '', '', '', '', ''],
        ['RN1', '', 'BLACK', '1', '', '', '', '', ''],
      ],
      PRODUCTS,
    );
    expect(list.rows.map((row) => row.problems.map((p) => p.key))).toEqual([
      ['import.unknownProduct'],
      ['import.noColour'],
      ['import.badCount', 'import.countTooBig'],
      [],
      ['import.rowTwice'],
    ]);
    expect(list.deliveries).toEqual([]);
  });

  it('needs the product, colour and at least one size column', () => {
    expect(readStockList([['Product', 'Colour'], ['RN1', 'Black']], PRODUCTS).missing).toEqual(['S, M, L, XL, XXL, XXXL']);
    expect(readStockList([['Colour', 'S'], ['Black', '1']], PRODUCTS).missing).toEqual(['Product']);
  });

  it('makes a template with every colour of every product', () => {
    expect(stockTemplate(PRODUCTS)).toEqual([
      ['Product', 'Product name', 'Colour', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'],
      ['RN1', 'Classic round neck', 'Black', '', '', '', '', '', ''],
      ['PL1', 'Club polo', 'White', '', '', '', '', '', ''],
    ]);
  });
});
