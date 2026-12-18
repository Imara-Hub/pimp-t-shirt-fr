import type { SaleFieldsFragment, ShiftFieldsFragment } from '@/gql/graphql';
import { PAYMENT_METHODS } from '@/lib/payments';

/** Today's shift as the server sends it, started from 0 with nothing taken yet. */
export function openShift(overrides: Partial<ShiftFieldsFragment> = {}): ShiftFieldsFragment & { __typename: 'Shift' } {
  return {
    __typename: 'Shift',
    id: 'shift-1',
    userName: 'Asha Juma',
    status: 'OPEN',
    openedAt: '2026-12-17T06:00:00.000Z',
    closedAt: null,
    closedByName: null,
    openingFloat: 0,
    salesCount: 0,
    refundsCount: 0,
    takings: PAYMENT_METHODS.map((method) => ({ __typename: 'PaymentTotal' as const, method, amount: 0 })),
    expectedCash: 0,
    countedCash: null,
    cashDifference: null,
    note: null,
    ...overrides,
  };
}

const LINE = {
  __typename: 'SaleLine' as const,
  sku: 'RN1-BLACK-M',
  productName: 'Classic round neck',
  colour: 'Black',
  size: 'M' as const,
  quantity: 2,
  unitPrice: 15_000,
  lineTotal: 30_000,
};

const CASH_PAYMENT = { __typename: 'Payment' as const, method: 'CASH' as const, amount: 30_000, reference: null };

/** A completed sale of two Black M shirts paid in cash. */
export function sale(overrides: Partial<SaleFieldsFragment> = {}): SaleFieldsFragment & { __typename: 'Sale' } {
  return {
    __typename: 'Sale',
    id: 'sale-1',
    number: 'S-000001',
    status: 'COMPLETED',
    cashierName: 'Asha Juma',
    createdAt: '2026-12-17T07:00:00.000Z',
    total: 30_000,
    customer: null,
    lines: [LINE],
    payments: [CASH_PAYMENT],
    refund: null,
    ...overrides,
  };
}
