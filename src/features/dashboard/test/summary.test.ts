import { describe, expect, it } from 'vitest';
import { greeting, marginPercent, setupSteps } from '../summary';

// Tanzania is UTC+3 all year.
describe('greeting', () => {
  it('follows the time in Tanzania, not the computer clock', () => {
    expect(greeting(new Date('2026-12-17T05:00:00Z'))).toBe('Good morning'); // 08:00 EAT
    expect(greeting(new Date('2026-12-17T09:00:00Z'))).toBe('Good afternoon'); // 12:00 EAT
    expect(greeting(new Date('2026-12-17T14:00:00Z'))).toBe('Good evening'); // 17:00 EAT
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

describe('setupSteps', () => {
  const empty = { productCount: 0, printPrices: [], designFee: 0, rushFee: 0, staffCount: 1 };

  it('lists staff for the Owner only', () => {
    expect(setupSteps({ role: 'OWNER', ...empty }).map((step) => step.label)).toContain('Add your staff');
    expect(setupSteps({ role: 'MANAGER', ...empty, staffCount: null }).map((step) => step.label)).not.toContain('Add your staff');
  });

  it('ticks off what is filled in', () => {
    const steps = setupSteps({
      role: 'OWNER',
      productCount: 1,
      printPrices: [{ printSize: 'A4', sides: 1 }],
      designFee: 5_000,
      rushFee: 0,
      staffCount: 3,
    });
    expect(Object.fromEntries(steps.map((step) => [step.label, step.done]))).toEqual({
      'Add your first t-shirt': true,
      'Set all 8 print prices': false,
      'Set the design fee': true,
      'Set the rush fee': false,
      'Add your staff': true,
    });
  });
});
