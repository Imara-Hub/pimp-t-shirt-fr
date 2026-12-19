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

export type Preset = 'today' | 'yesterday' | 'last7' | 'thisMonth';

/** The quick choices above the report and the sales, worked out from today's shop date. */
export function presetRanges(t: Translate, today: string): { key: Preset; label: string; range: DateRange }[] {
  return [
    { key: 'today', label: t('range.today'), range: { from: today, to: today } },
    { key: 'yesterday', label: t('range.yesterday'), range: { from: addDays(today, -1), to: addDays(today, -1) } },
    { key: 'last7', label: t('range.last7'), range: { from: addDays(today, -6), to: today } },
    { key: 'thisMonth', label: t('range.thisMonth'), range: { from: `${today.slice(0, 8)}01`, to: today } },
  ];
}

/** Midnight at the start of a shop day, in Tanzania (always UTC+3). */
export function dayStart(date: string): string {
  return `${date}T00:00:00+03:00`;
}

/** The moments a range of shop days starts and ends, the end exclusive. */
export function rangeMoments(range: DateRange): { from: string; to: string } {
  return { from: dayStart(range.from), to: dayStart(addDays(range.to, 1)) };
}

/** Profit as a share of revenue, rounded; null when nothing was sold. */
export function marginPercent(revenue: number, profit: number): number | null {
  return revenue === 0 ? null : Math.round((profit / revenue) * 100);
}
