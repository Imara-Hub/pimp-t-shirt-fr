import { describe, expect, it } from 'vitest';
import { findPrintPrice, sidesLabel } from '../catalogue';

describe('print prices', () => {
  const prices = [
    { printSize: 'A4' as const, sides: 1, price: 5000 },
    { printSize: 'A4' as const, sides: 2, price: 9000 },
  ];

  it('finds the price for a size and number of sides', () => {
    expect(findPrintPrice(prices, 'A4', 2)?.price).toBe(9000);
  });

  it('returns undefined when that price is not set, or before prices load', () => {
    expect(findPrintPrice(prices, 'A3', 1)).toBeUndefined();
    expect(findPrintPrice(undefined, 'A4', 1)).toBeUndefined();
  });

  it('names the sides', () => {
    expect(sidesLabel(1)).toBe('1 side');
    expect(sidesLabel(2)).toBe('Front and back');
  });
});
