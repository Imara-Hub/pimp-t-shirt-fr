import { describe, expect, it } from 'vitest';
import { axisTicks, compactMoney, dayLabel, greeting, marginPercent } from '../summary';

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

describe('axisTicks', () => {
  it('steps in round amounts to just above the largest day', () => {
    expect(axisTicks(59_000)).toEqual([0, 20_000, 40_000, 60_000]);
    expect(axisTicks(250_000)).toEqual([0, 100_000, 200_000, 300_000]);
    expect(axisTicks(60_000)).toEqual([0, 20_000, 40_000, 60_000]);
  });

  it('still draws a scale for a week with no money', () => {
    expect(axisTicks(0)).toEqual([0, 500, 1_000]);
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
