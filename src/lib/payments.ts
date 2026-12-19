import type { PaymentInput, PaymentMethod } from '@/gql/graphql';

export const PAYMENT_METHODS = [
  'CASH',
  'MPESA',
  'MIXX_BY_YAS',
  'AIRTEL_MONEY',
  'HALOPESA',
  'BANK',
] as const satisfies readonly PaymentMethod[];

/**
 * One colour a payment method everywhere, whatever its rank: `chart` is the chart palette's categorical slot in this
 * fixed order (checked for colour-blind readers), `palette` the Chakra colour of the same hue for badges.
 */
export const PAYMENT_COLOURS: Record<PaymentMethod, { chart: string; palette: string }> = {
  CASH: { chart: '#257de0', palette: 'blue' },
  MPESA: { chart: '#f47230', palette: 'orange' },
  MIXX_BY_YAS: { chart: '#00b894', palette: 'teal' },
  AIRTEL_MONEY: { chart: '#f2a600', palette: 'yellow' },
  HALOPESA: { chart: '#ee7fac', palette: 'pink' },
  BANK: { chart: '#008a17', palette: 'green' },
};

/** A payment as typed: `amount` holds digits only. */
export interface PaymentRow {
  method: PaymentMethod;
  amount: string;
  reference: string;
}

export const CASH_ROW: PaymentRow = { method: 'CASH', amount: '', reference: '' };

/** Mobile money and bank payments have a transaction id; cash does not. */
export function hasReference(method: PaymentMethod): boolean {
  return method !== 'CASH';
}

/**
 * The payments to send. With `wholeAmount`, a single row pays exactly that, so the cashier only types amounts when
 * the customer splits; without it every row needs its amount.
 */
export function toPayments(rows: readonly PaymentRow[], wholeAmount: number | null): PaymentInput[] {
  return rows.map((row) => ({
    method: row.method,
    amount: rows.length === 1 && wholeAmount !== null ? wholeAmount : Number(row.amount || 0),
    reference: hasReference(row.method) ? row.reference.trim() || null : null,
  }));
}

export function sumPayments(payments: readonly { amount: number }[]): number {
  return payments.reduce((sum, payment) => sum + payment.amount, 0);
}
