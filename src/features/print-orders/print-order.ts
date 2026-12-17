import type { PaymentInput, PrintLineKind, PrintOrderFieldsFragment, PrintPosition, PrintSize, Size } from '@/gql/graphql';
import { formatMoney } from '@/lib/money';
import { sumPayments } from '@/lib/payments';
import { DTF_SHEET_SIZE, POSITION_LABELS } from '@/lib/validation/print-order';

export type PrintOrder = PrintOrderFieldsFragment;

/** "1 DTF sheet", "3 DTF sheets". */
export function sheetsLabel(sheets: number): string {
  return `${sheets} DTF ${sheets === 1 ? 'sheet' : 'sheets'}`;
}

/** "2 × M", "3 DTF sheets (57 × 100 cm)", "Design fee", "Rush fee". */
export function lineLabel(line: { kind: PrintLineKind; size?: Size | null; quantity: number }): string {
  if (line.kind === 'DTF_SHEETS') return `${sheetsLabel(line.quantity)} (${DTF_SHEET_SIZE})`;
  if (line.kind === 'DESIGN_FEE') return 'Design fee';
  if (line.kind === 'RUSH_FEE') return 'Rush fee';
  return `${line.quantity} × ${line.size ?? ''}`;
}

/** "Front A4 · Back A4". */
export function placementsLabel(placements: readonly { position: PrintPosition; printSize: PrintSize }[]): string {
  return placements.map((placement) => `${POSITION_LABELS[placement.position]} ${placement.printSize}`).join(' · ');
}

/**
 * Why these payments cannot be taken, or null. `min` is what must be paid now (the deposit), `max` what may be
 * (the total or the balance). No payments at all is fine when nothing is due.
 */
export function paymentProblem(payments: readonly PaymentInput[], { min, max }: { min: number; max: number }): string | null {
  const paid = sumPayments(payments);
  if (payments.length > 1 && payments.some((payment) => payment.amount <= 0)) {
    return 'Enter an amount for each payment, or remove it.';
  }
  if (paid < min) return `Take at least ${formatMoney(min)}.`;
  if (paid > max) return `Only ${formatMoney(max)} can be paid.`;
  return null;
}

/** The payments worth sending: a single empty row means nothing is paid now. */
export function paymentsToSend(payments: readonly PaymentInput[]): PaymentInput[] {
  return payments.length === 1 && payments[0]?.amount === 0 ? [] : [...payments];
}
