import { describe, expect, it } from 'vitest';
import { variant } from '@/features/stock/test/fixtures';
import type { PaymentRow } from '@/lib/payments';
import { addToCart, cartTotal, changeDue, leftToAdd, paymentsFor, saleProblem, setQuantity } from '../cart';

const blackM = variant({ available: 2 });
const whiteL = variant({ id: 'v-white-l', colour: 'White', size: 'L', sku: 'RN1-WHITE-L', available: 5 });
const cash = (amount = ''): PaymentRow => ({ method: 'CASH', amount, reference: '' });

describe('cart', () => {
  it('adds a shirt, and one more each time, up to what is available', () => {
    let cart = addToCart([], blackM);
    cart = addToCart(cart, blackM);
    cart = addToCart(cart, blackM);
    expect(cart).toEqual([{ variant: blackM, quantity: 2 }]);
    expect(addToCart([], variant({ available: 0 }))).toEqual([]);
  });

  it('adds several at once, capped at what is available, and says how many more can go in', () => {
    expect(addToCart([], whiteL, 3)).toEqual([{ variant: whiteL, quantity: 3 }]);
    const cart = addToCart(addToCart([], whiteL, 3), whiteL, 9);
    expect(cart).toEqual([{ variant: whiteL, quantity: 5 }]);
    expect(leftToAdd(addToCart([], whiteL, 3), whiteL)).toBe(2);
    expect(leftToAdd(cart, whiteL)).toBe(0);
    expect(leftToAdd([], blackM)).toBe(2);
  });

  it('sets quantities within 0 and available, removing at 0', () => {
    const cart = [
      { variant: blackM, quantity: 1 },
      { variant: whiteL, quantity: 1 },
    ];
    expect(setQuantity(cart, whiteL, 9)).toEqual([cart[0], { variant: whiteL, quantity: 5 }]);
    expect(setQuantity(cart, blackM, 0)).toEqual([cart[1]]);
    // Another till sold some meanwhile: the latest copy caps the line and is kept.
    const fewer = { ...whiteL, available: 2 };
    expect(setQuantity(cart, fewer, 4)).toEqual([cart[0], { variant: fewer, quantity: 2 }]);
    expect(cartTotal(cart)).toBe(30_000);
  });
});

describe('payments', () => {
  const cart = [{ variant: blackM, quantity: 2 }];

  it('lets one payment cover the whole total', () => {
    expect(paymentsFor(30_000, [cash()])).toEqual({ payments: [{ method: 'CASH', amount: 30_000, reference: null }], remaining: 0 });
    expect(saleProblem(cart, [cash()])).toBeNull();
  });

  it('splits across methods, keeping transaction ids only for mobile money and bank', () => {
    const rows: PaymentRow[] = [cash('10000'), { method: 'MPESA', amount: '20000', reference: ' QK12 ' }];
    expect(paymentsFor(30_000, rows).payments).toEqual([
      { method: 'CASH', amount: 10_000, reference: null },
      { method: 'MPESA', amount: 20_000, reference: 'QK12' },
    ]);
    expect(saleProblem(cart, rows)).toBeNull();
  });

  it('explains what is missing', () => {
    expect(saleProblem([], [cash()])).toBe('Add a shirt first.');
    expect(saleProblem(cart, [cash('10000'), cash('')])).toBe('Enter an amount for each payment, or remove it.');
    expect(saleProblem(cart, [cash('10000'), cash('5000')])).toBe('TZS 15,000 still to pay.');
    expect(saleProblem(cart, [cash('20000'), cash('20000')])).toBe('The payments are TZS 10,000 more than the total.');
  });

  it('works out change from the cash handed over', () => {
    expect(changeDue('50000', [cash()], 30_000)).toBe(20_000);
    expect(changeDue('20000', [cash()], 30_000)).toBeNull();
    expect(changeDue('', [cash()], 30_000)).toBeNull();
  });
});
