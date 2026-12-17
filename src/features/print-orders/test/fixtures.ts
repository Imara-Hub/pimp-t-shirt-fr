import type { PrintOrderFieldsFragment } from '@/gql/graphql';

const CUSTOMER = { __typename: 'Customer' as const, id: 'c-1', name: 'Juma Ally', phone: '+255754111222', balanceOwed: 52_000 };
const PLACEMENT = (position: 'FRONT' | 'BACK') => ({ __typename: 'PrintPlacement' as const, position, printSize: 'A4' as const });
const LINE = { __typename: 'PrintOrderLine' as const, kind: 'SHIRT' as const, size: 'M' as const, sku: 'RN1-BLACK-M' };
const FEE = { __typename: 'PrintOrderLine' as const, kind: 'DESIGN_FEE' as const, size: null, sku: null };
const DEPOSIT = {
  __typename: 'OrderPayment' as const,
  method: 'CASH' as const,
  amount: 52_000,
  reference: null,
  cashierName: 'Asha Juma',
  paidAt: '2026-12-17T07:00:00.000Z',
};

/** Two M printed A4 front and back plus the design fee: 2 × 33,000 + 5,000; half paid. */
export function printOrder(
  overrides: Partial<PrintOrderFieldsFragment> = {},
): PrintOrderFieldsFragment & { __typename: 'PrintOrder' } {
  return {
    __typename: 'PrintOrder',
    id: 'po-1',
    number: 'P-000001',
    status: 'OPEN',
    stage: 'WAITING',
    overdue: false,
    readyAt: null,
    uncollected: false,
    collected: null,
    customer: CUSTOMER,
    productName: 'Classic round neck',
    colour: 'Black',
    placements: [PLACEMENT('FRONT'), PLACEMENT('BACK')],
    designUrl: 'https://example.com/design.png',
    notes: null,
    dueDate: '2026-12-24T20:59:00.000Z',
    rush: false,
    depositPercent: 50,
    depositDue: 35_500,
    lines: [
      { ...LINE, quantity: 2, unitPrice: 33_000, lineTotal: 66_000 },
      { ...FEE, quantity: 1, unitPrice: 5_000, lineTotal: 5_000 },
    ],
    shirtCount: 2,
    total: 71_000,
    paid: 52_000,
    balance: 19_000,
    payments: [DEPOSIT],
    cancellation: null,
    createdByName: 'Asha Juma',
    createdAt: '2026-12-17T07:00:00.000Z',
    ...overrides,
  };
}
