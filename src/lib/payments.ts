import type { PaymentMethod } from '@/gql/graphql';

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
