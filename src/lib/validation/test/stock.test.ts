import { describe, expect, it } from 'vitest';
import { adjustSchema, checkDelivery, emptyQuantities, type DeliveryRow } from '../stock';

const row = (colour: string, quantities: Partial<ReturnType<typeof emptyQuantities>>, hex = '#C62828'): DeliveryRow => ({
  colour,
  hex,
  quantities: { ...emptyQuantities(), ...quantities },
});
const KNOWN = new Set(['BLACK']);

describe('checkDelivery', () => {
  it('sends every colour with a count, its sizes smallest first; blank rows are skipped', () => {
    const result = checkDelivery(
      [row('Black', { XL: '5', M: '20', L: '0' }), row('White', {}), row(' Red ', { S: '3' })],
      '  ',
      KNOWN,
    );
    expect(result).toEqual({
      ok: true,
      colours: [
        // A colour the product has: no swatch sent. A new one: its swatch.
        { colour: 'Black', hex: null, quantities: [{ size: 'M', quantity: 20 }, { size: 'XL', quantity: 5 }] },
        { colour: 'Red', hex: '#C62828', quantities: [{ size: 'S', quantity: 3 }] },
      ],
      note: null,
      shirts: 28,
    });
  });

  it('asks for at least one size, a colour for a row with counts, each colour once, and at most 10,000', () => {
    expect(checkDelivery([row('Black', {})], '', KNOWN)).toMatchObject({
      ok: false,
      form: 'Enter how many arrived for at least one size',
    });
    expect(checkDelivery([row('  ', { M: '1' })], '', KNOWN)).toMatchObject({
      ok: false,
      rows: { 0: { colour: 'Enter the colour' } },
    });
    expect(checkDelivery([row('Navy blue', { M: '1' }), row('NAVY-BLUE', { L: '1' })], '', KNOWN)).toMatchObject({
      ok: false,
      rows: { 1: { colour: 'List each colour only once' } },
    });
    expect(checkDelivery([row('Black', { M: '10001' })], '', KNOWN)).toMatchObject({
      ok: false,
      rows: { 0: { quantities: 'At most 10,000 at a time' } },
    });
  });
});

describe('adjustSchema', () => {
  const adjust = (values: { reason: 'ADJUST' | 'SPOILAGE'; count: string; note?: string }) =>
    adjustSchema(10).safeParse({ note: 'Counted after closing', ...values });

  it('turns a count into the change from what the shop has', () => {
    expect(adjust({ reason: 'ADJUST', count: '7' }).data).toEqual({ reason: 'ADJUST', quantity: -3, note: 'Counted after closing' });
    expect(adjust({ reason: 'ADJUST', count: '12' }).data?.quantity).toBe(2);
  });

  it('takes spoiled shirts as a positive number', () => {
    expect(adjust({ reason: 'SPOILAGE', count: '2' }).data?.quantity).toBe(2);
  });

  it('refuses no change, a blank count and a missing reason note', () => {
    expect(adjust({ reason: 'ADJUST', count: '10' }).error?.issues[0]?.message).toBe('That is already the count (10)');
    expect(adjust({ reason: 'SPOILAGE', count: '0' }).error?.issues[0]?.message).toBe('Enter how many were spoiled');
    expect(adjust({ reason: 'ADJUST', count: '' }).error?.issues[0]?.message).toBe('Enter a number');
    expect(adjust({ reason: 'ADJUST', count: '7', note: 'x' }).error?.issues[0]?.message).toBe('Say why, in at least 3 characters');
  });
});
