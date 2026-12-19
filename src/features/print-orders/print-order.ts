import type { PaymentInput, PrintLineKind, PrintOrderFieldsFragment, PrintPosition, PrintSize, Size } from '@/gql/graphql';
import { formatMoney } from '@/lib/money';
import { sumPayments } from '@/lib/payments';
import type { Translate } from '@/lib/i18n/i18n';
import { DTF_SHEET_SIZE } from '@/lib/validation/print-order';

export type PrintOrder = PrintOrderFieldsFragment;

/** "1 DTF sheet", "3 DTF sheets". */
export function sheetsLabel(t: Translate, sheets: number): string {
  return t(sheets === 1 ? 'print.sheets.one' : 'print.sheets.many', { count: sheets });
}

/** "2 × M", "3 DTF sheets (57 × 100 cm)", "Design fee", "Rush fee". */
export function lineLabel(t: Translate, line: { kind: PrintLineKind; size?: Size | null; quantity: number }): string {
  if (line.kind === 'DTF_SHEETS') return `${sheetsLabel(t, line.quantity)} (${DTF_SHEET_SIZE})`;
  if (line.kind === 'DESIGN_FEE') return t('print.designFee');
  if (line.kind === 'RUSH_FEE') return t('print.rushFee');
  return `${line.quantity} × ${line.size ?? ''}`;
}

/** "Front A4 · Back A4". */
export function placementsLabel(t: Translate, placements: readonly { position: PrintPosition; printSize: PrintSize }[]): string {
  return placements.map((placement) => `${t(`position.${placement.position}`)} ${placement.printSize}`).join(' · ');
}

/**
 * Why these payments cannot be taken, or null. `min` is what must be paid now (the deposit), `max` what may be
 * (the total or the balance). No payments at all is fine when nothing is due.
 */
export function paymentProblem(
  t: Translate,
  payments: readonly PaymentInput[],
  { min, max }: { min: number; max: number },
): string | null {
  const paid = sumPayments(payments);
  if (payments.length > 1 && payments.some((payment) => payment.amount <= 0)) return t('print.payEach');
  if (paid < min) return t('print.payAtLeast', { amount: formatMoney(min) });
  if (paid > max) return t('print.payAtMost', { amount: formatMoney(max) });
  return null;
}

/** The payments worth sending: a single empty row means nothing is paid now. */
export function paymentsToSend(payments: readonly PaymentInput[]): PaymentInput[] {
  return payments.length === 1 && payments[0]?.amount === 0 ? [] : [...payments];
}
