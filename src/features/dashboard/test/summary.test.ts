import { describe, expect, it } from 'vitest';
import { busyHours, compactMoney, dayLabel, greeting, marginPercent } from '../summary';

// Tanzania is UTC+3 all year.
describe('greeting', () => {
  it('follows the time in Tanzania, not the computer clock', () => {
    expect(greeting(new Date('2026-12-17T05:00:00Z'))).toBe('dash.morning'); // 08:00 EAT
    expect(greeting(new Date('2026-12-17T09:00:00Z'))).toBe('dash.afternoon'); // 12:00 EAT
    expect(greeting(new Date('2026-12-17T14:00:00Z'))).toBe('dash.evening'); // 17:00 EAT
  });
});

describe('marginPercent', () => {
  it('is the profit share of the price, rounded', () => {
    expect(marginPercent(15_000, 9_000)).toBe(40);
    expect(marginPercent(18_000, 8_000)).toBe(56);
    expect(marginPercent(10_000, 12_000)).toBe(-20);
    expect(marginPercent(0, 0)).toBeNull();
  });
});

describe('busyHours', () => {
  it('shows 9:00 to 18:00 with the sales in them, widened for a sale outside those hours', () => {
    const day = busyHours([{ hour: 11, salesCount: 2 }]);
    expect(day.map((row) => row.hour)).toEqual([9, 10, 11, 12, 13, 14, 15, 16, 17, 18]);
    expect(day.find((row) => row.hour === 11)?.salesCount).toBe(2);
    expect(day.filter((row) => row.salesCount === 0)).toHaveLength(9);
    expect(busyHours([{ hour: 7, salesCount: 1 }, { hour: 20, salesCount: 3 }]).map((row) => row.hour)).toEqual([
      7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
    ]);
  });
});

describe('compactMoney', () => {
  it('shortens thousands and millions for chart labels', () => {
    expect(compactMoney(800)).toBe('800');
    expect(compactMoney(59_000)).toBe('59k');
    expect(compactMoney(12_500)).toBe('12.5k');
    expect(compactMoney(1_250_000)).toBe('1.3M');
  });
});

describe('dayLabel', () => {
  it('names the shop date, whatever the computer clock', () => {
    expect(dayLabel('2026-12-17')).toBe('Thu 17 Dec');
  });
});
