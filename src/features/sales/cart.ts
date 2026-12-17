import type { PaymentInput, PaymentMethod, SaleFieldsFragment } from '@/gql/graphql';
import { formatMoney } from '@/lib/money';
import type { Variant } from '@/features/stock/stock';

export type Sale = SaleFieldsFragment;

export interface CartLine {
  variant: Variant;
  quantity: number;
}

/** One more of this shirt, but never more than are available. */
export function addToCart(cart: readonly CartLine[], variant: Variant): CartLine[] {
  const line = cart.find((candidate) => candidate.variant.id === variant.id);
  if (!line) return variant.available > 0 ? [...cart, { variant, quantity: 1 }] : [...cart];
  return setQuantity(cart, variant.id, line.quantity + 1);
}

/** Sets a line's quantity, kept between 0 and what is available; 0 removes the line. */
export function setQuantity(cart: readonly CartLine[], variantId: string, quantity: number): CartLine[] {
  return cart.flatMap((line) => {
    if (line.variant.id !== variantId) return [line];
    const kept = Math.min(Math.max(quantity, 0), line.variant.available);
    return kept === 0 ? [] : [{ ...line, quantity: kept }];
  });
}

export function cartTotal(cart: readonly CartLine[]): number {
  return cart.reduce((sum, line) => sum + line.variant.product.price * line.quantity, 0);
}

/** A payment as typed: `amount` holds digits only. */
export interface PaymentRow {
  method: PaymentMethod;
  amount: string;
  reference: string;
}

/** Mobile money and bank payments have a transaction id; cash does not. */
export function hasReference(method: PaymentMethod): boolean {
  return method !== 'CASH';
}

/**
 * The payments to send. With one row it pays the whole total, so the cashier only types amounts when the customer
 * splits. `remaining` is what is still unpaid (negative when too much was entered).
 */
export function paymentsFor(total: number, rows: readonly PaymentRow[]): { payments: PaymentInput[]; remaining: number } {
  const payments = rows.map((row) => ({
    method: row.method,
    amount: rows.length === 1 ? total : Number(row.amount || 0),
    reference: hasReference(row.method) ? row.reference.trim() || null : null,
  }));
  return { payments, remaining: total - payments.reduce((sum, payment) => sum + payment.amount, 0) };
}

/** Why the sale cannot be completed yet, or null when it can. */
export function saleProblem(cart: readonly CartLine[], rows: readonly PaymentRow[]): string | null {
  if (cart.length === 0) return 'Add a shirt first.';
  const { payments, remaining } = paymentsFor(cartTotal(cart), rows);
  if (payments.some((payment) => payment.amount <= 0)) return 'Enter an amount for each payment, or remove it.';
  if (remaining > 0) return `${formatMoney(remaining)} still to pay.`;
  if (remaining < 0) return `The payments are ${formatMoney(-remaining)} more than the total.`;
  return null;
}

/** Change to give for the cash handed over, or null when not enough was handed over (or nothing was typed). */
export function changeDue(received: string, rows: readonly PaymentRow[], total: number): number | null {
  if (received === '' || total === 0) return null;
  const cash = paymentsFor(total, rows).payments.find((payment) => payment.method === 'CASH');
  if (!cash) return null;
  const change = Number(received) - cash.amount;
  return change >= 0 ? change : null;
}
