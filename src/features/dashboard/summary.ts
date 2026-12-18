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

/** Round gridline amounts from 0 up to just above `max`: 59,000 → 0, 20,000, 40,000, 60,000. An empty week still gets a scale. */
export function axisTicks(max: number, count = 3): number[] {
  const top = Math.max(max, 1_000);
  const rough = top / count;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((factor) => factor * magnitude).find((candidate) => candidate >= rough) ?? 10 * magnitude;
  const steps = Math.ceil(top / step);
  return Array.from({ length: steps + 1 }, (_, index) => index * step);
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

