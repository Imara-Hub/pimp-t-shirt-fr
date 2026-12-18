import type { Translate } from '@/lib/i18n/i18n';

/** A report range in shop days, both included. */
export interface DateRange {
  from: string;
  to: string;
}

export function addDays(date: string, days: number): string {
  const moved = new Date(`${date}T00:00:00Z`);
  moved.setUTCDate(moved.getUTCDate() + days);
  return moved.toISOString().slice(0, 10);
}

/** The quick choices above the report, worked out from today's shop date. */
export function presetRanges(t: Translate, today: string): { label: string; range: DateRange }[] {
  return [
    { label: t('range.today'), range: { from: today, to: today } },
    { label: t('range.yesterday'), range: { from: addDays(today, -1), to: addDays(today, -1) } },
    { label: t('range.last7'), range: { from: addDays(today, -6), to: today } },
    { label: t('range.thisMonth'), range: { from: `${today.slice(0, 8)}01`, to: today } },
  ];
}

/** Profit as a share of revenue, rounded; null when nothing was sold. */
export function marginPercent(revenue: number, profit: number): number | null {
  return revenue === 0 ? null : Math.round((profit / revenue) * 100);
}
