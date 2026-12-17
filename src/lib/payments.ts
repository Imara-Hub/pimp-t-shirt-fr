import type { PaymentInput, PaymentMethod } from '@/gql/graphql';

export const PAYMENT_METHODS = [
  'CASH',
  'MPESA',
  'MIXX_BY_YAS',
  'AIRTEL_MONEY',
  'HALOPESA',
  'BANK',
] as const satisfies readonly PaymentMethod[];

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  CASH: 'Cash',
  MPESA: 'M-Pesa',
  MIXX_BY_YAS: 'Mixx by Yas',
  AIRTEL_MONEY: 'Airtel Money',
  HALOPESA: 'HaloPesa',
  BANK: 'Bank',
};

export const PAYMENT_OPTIONS = PAYMENT_METHODS.map((method) => ({ value: method, label: PAYMENT_LABELS[method] }));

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
