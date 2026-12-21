import type { ShiftFieldsFragment } from '@/gql/graphql';
import type { Translate } from '@/lib/i18n/i18n';
import { formatMoney } from '@/lib/money';

export type Shift = ShiftFieldsFragment;

/** How a counted drawer compares with what it should hold. */
export function differenceLabel(t: Translate, difference: number): string {
  if (difference === 0) return t('shift.exact');
  return difference > 0
    ? t('shift.over', { amount: formatMoney(difference) })
    : t('shift.short', { amount: formatMoney(-difference) });
}

/** Green when right, orange when over, red when short. */
export function differencePalette(difference: number): 'green' | 'orange' | 'red' {
  if (difference === 0) return 'green';
  return difference > 0 ? 'orange' : 'red';
}

/** Only the methods money actually moved through, so the list stays short. */
export function usedTakings(shift: Shift): Shift['takings'] {
  return shift.takings.filter((taking) => taking.amount !== 0);
}
