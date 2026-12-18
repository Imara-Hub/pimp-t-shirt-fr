import { describe, expect, it } from 'vitest';
import { translatorFor } from '@/lib/i18n/i18n';
import { marginPercent, presetRanges, rangeMoments } from '../ranges';

describe('presetRanges', () => {
  it('works out today, yesterday, the last 7 days and this month, across month ends', () => {
    expect(presetRanges(translatorFor('en'), '2026-03-03')).toEqual([
      { key: 'today', label: 'Today', range: { from: '2026-03-03', to: '2026-03-03' } },
      { key: 'yesterday', label: 'Yesterday', range: { from: '2026-03-02', to: '2026-03-02' } },
      { key: 'last7', label: 'Last 7 days', range: { from: '2026-02-25', to: '2026-03-03' } },
      { key: 'thisMonth', label: 'This month', range: { from: '2026-03-01', to: '2026-03-03' } },
    ]);
  });
});

describe('rangeMoments', () => {
  it('runs from midnight in Tanzania on the first day to midnight after the last', () => {
    expect(rangeMoments({ from: '2026-02-28', to: '2026-02-28' })).toEqual({
      from: '2026-02-28T00:00:00+03:00',
      to: '2026-03-01T00:00:00+03:00',
    });
  });
});

describe('marginPercent', () => {
  it('is profit over revenue, or nothing without sales', () => {
    expect(marginPercent(134_000, 77_500)).toBe(58);
    expect(marginPercent(0, 0)).toBeNull();
  });
});
