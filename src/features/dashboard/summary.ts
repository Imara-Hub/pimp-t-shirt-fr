import { LOCALES, type Language } from '@/lib/i18n/i18n';
import { SHOP_TIME_ZONE } from '@/lib/time';

const hourFormat = new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: SHOP_TIME_ZONE });

/** "Good morning" and so on, by the time in Tanzania. */
export function greeting(now: Date): 'dash.morning' | 'dash.afternoon' | 'dash.evening' {
  const hour = Number(hourFormat.format(now));
  if (hour < 12) return 'dash.morning';
  if (hour < 17) return 'dash.afternoon';
  return 'dash.evening';
}

/** Profit on one sale as a share of the price, rounded: 15,000 sold, 9,000 cost → 40. */
export function marginPercent(price: number, cost: number): number | null {
  if (price <= 0) return null;
  return Math.round(((price - cost) / price) * 100);
}

/** Shop hours always shown on the busy-hours chart, widened to take in any sale made earlier or later. */
const OPENING_HOUR = 9;
const CLOSING_HOUR = 18;

/** Every hour from opening (or the first sale) to closing (or the last sale), with its sales: 0 where there were none. */
export function busyHours(byHour: readonly { hour: number; salesCount: number }[]): { hour: number; salesCount: number }[] {
  const counts = new Map(byHour.map((row) => [row.hour, row.salesCount]));
  const first = Math.min(OPENING_HOUR, ...counts.keys());
  const last = Math.max(CLOSING_HOUR, ...counts.keys());
  return Array.from({ length: last - first + 1 }, (_, index) => ({ hour: first + index, salesCount: counts.get(first + index) ?? 0 }));
}

/** Short money for chart labels: 59,000 → "59k", 1,250,000 → "1.3M", 800 → "800". */
export function compactMoney(amount: number): string {
  if (amount >= 1_000_000) return `${Number((amount / 1_000_000).toFixed(1))}M`;
  if (amount >= 1_000) return `${Number((amount / 1_000).toFixed(1))}k`;
  return amount.toString();
}

/** A shop date for chart labels: "2026-12-17" → "Thu 17 Dec". */
export function dayLabel(date: string, language: Language = 'en'): string {
  const format = new Intl.DateTimeFormat(LOCALES[language], { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
  return format.format(new Date(`${date}T00:00:00Z`)).replace(',', '');
}

