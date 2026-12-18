import { describe, expect, it } from 'vitest';
import { translatorFor } from '@/lib/i18n/i18n';
import { marginPercent, presetRanges } from '../ranges';

describe('presetRanges', () => {
  it('works out today, yesterday, the last 7 days and this month, across month ends', () => {
    expect(presetRanges(translatorFor('en'), '2026-03-03')).toEqual([
      { label: 'Today', range: { from: '2026-03-03', to: '2026-03-03' } },
      { label: 'Yesterday', range: { from: '2026-03-02', to: '2026-03-02' } },
      { label: 'Last 7 days', range: { from: '2026-02-25', to: '2026-03-03' } },
      { label: 'This month', range: { from: '2026-03-01', to: '2026-03-03' } },
    ]);
  });
});

describe('marginPercent', () => {
  it('is profit over revenue, or nothing without sales', () => {
    expect(marginPercent(134_000, 77_500)).toBe(58);
    expect(marginPercent(0, 0)).toBeNull();
  });
});
