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
 * One colour a payment method everywhere, whatever its rank: `chart` is its colour in charts (the theme's payment
 * tokens, light or dark), `palette` the Chakra colour of the same hue for badges.
 */
export const PAYMENT_COLOURS: Record<PaymentMethod, { chart: string; palette: string }> = {
  CASH: { chart: 'var(--chakra-colors-payment-cash)', palette: 'blue' },
  MPESA: { chart: 'var(--chakra-colors-payment-mpesa)', palette: 'orange' },
  MIXX_BY_YAS: { chart: 'var(--chakra-colors-payment-mixx)', palette: 'teal' },
  AIRTEL_MONEY: { chart: 'var(--chakra-colors-payment-airtel)', palette: 'yellow' },
  HALOPESA: { chart: 'var(--chakra-colors-payment-halopesa)', palette: 'pink' },
  BANK: { chart: 'var(--chakra-colors-payment-bank)', palette: 'green' },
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
