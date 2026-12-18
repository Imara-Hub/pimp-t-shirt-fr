import { describe, expect, it } from 'vitest';
import { dueDateTime, printOrderSchema, priceSpec, type PrintOrderValues } from '@/lib/validation/print-order';
import { translatorFor } from '@/lib/i18n/i18n';
import { shopToday } from '@/lib/time';
import { lineLabel, paymentProblem, paymentsToSend, placementsLabel } from '../print-order';

const values = (overrides: Partial<PrintOrderValues> = {}): PrintOrderValues => ({
  customerId: 'c-1',
  productId: 'p-1',
  colour: 'Black',
  quantities: { M: '2', L: '', S: '0' },
  placements: { FRONT: 'A4', BACK: '', SLEEVE: 'A6' },
  sheets: '3',
  designUrl: '',
  notes: '',
  dueDate: '2026-12-24',
  rush: true,
  depositPercent: '30',
  ...overrides,
});

describe('print order form', () => {
  it('builds the price request from what is filled in, or nothing yet', () => {
    expect(priceSpec(values())).toEqual({
      productId: 'p-1',
      sizes: [{ size: 'M', quantity: 2 }],
      placements: [
        { position: 'FRONT', printSize: 'A4' },
        { position: 'SLEEVE', printSize: 'A6' },
      ],
      sheets: 3,
      rush: true,
      depositPercent: 30,
    });
    expect(priceSpec(values({ placements: { FRONT: '', BACK: '', SLEEVE: '' } }))).toBeNull();
    expect(priceSpec(values({ quantities: {} }))).toBeNull();
    expect(priceSpec(values({ sheets: '0' }))).toBeNull();
    expect(priceSpec(values({ sheets: '101' }))).toBeNull();
  });

  it('asks for sizes, a print position, whole sheets and a web link', () => {
    const result = printOrderSchema.safeParse(
      values({ quantities: {}, placements: { FRONT: '', BACK: '', SLEEVE: '' }, sheets: '0', designUrl: 'ftp://x' }),
    );
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.path[0])).toEqual(['sheets', 'designUrl', 'sizes', 'placements']);
  });

  it('makes the due date the end of that day in Tanzania', () => {
    expect(dueDateTime('2026-12-24')).toBe('2026-12-24T20:59:00.000Z');
    expect(shopToday(new Date('2026-12-17T22:30:00Z'))).toBe('2026-12-18');
  });
});

const t = translatorFor('en');

describe('print order labels and payments', () => {
  it('labels lines and prints', () => {
    expect(lineLabel(t, { kind: 'SHIRT', size: 'M', quantity: 2 })).toBe('2 × M');
    expect(lineLabel(t, { kind: 'RUSH_FEE', size: null, quantity: 1 })).toBe('Rush fee');
    expect(lineLabel(t, { kind: 'DTF_SHEETS', size: null, quantity: 1 })).toBe('1 DTF sheet (57 × 100 cm)');
    expect(lineLabel(t, { kind: 'DTF_SHEETS', size: null, quantity: 3 })).toBe('3 DTF sheets (57 × 100 cm)');
    expect(placementsLabel(t, [{ position: 'FRONT', printSize: 'A4' }, { position: 'SLEEVE', printSize: 'A6' }])).toBe(
      'Front A4 · Sleeve A6',
    );
  });

  it('needs at least the deposit and at most what is due', () => {
    const cash = (amount: number) => ({ method: 'CASH' as const, amount, reference: null });
    expect(paymentProblem(t, [cash(30_000)], { min: 35_500, max: 71_000 })).toBe('Take at least TZS 35,500.');
    expect(paymentProblem(t, [cash(80_000)], { min: 35_500, max: 71_000 })).toBe('Only TZS 71,000 can be paid.');
    expect(paymentProblem(t, [cash(40_000), cash(0)], { min: 35_500, max: 71_000 })).toBe(
      'Enter an amount for each payment, or remove it.',
    );
    expect(paymentProblem(t, [cash(0)], { min: 0, max: 71_000 })).toBeNull();
    expect(paymentProblem(t, [cash(0)], { min: 35_500, max: 71_000 })).toBe('Take at least TZS 35,500.');
    expect(paymentsToSend([cash(0)])).toEqual([]);
    expect(paymentsToSend([cash(5)])).toEqual([cash(5)]);
  });
});
