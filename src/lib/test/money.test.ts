import { describe, expect, it } from 'vitest';
import { formatAmount, formatMoney, moneyDigits } from '../money';
import { formatPhone, localPhone } from '../phone';

describe('money', () => {
  it('formats whole TZS with thousands separators', () => {
    expect(formatMoney(15_000)).toBe('TZS 15,000');
    expect(formatAmount(3_000_000_000)).toBe('3,000,000,000');
    expect(formatMoney(0)).toBe('TZS 0');
  });

  it('keeps only the digits typed, without leading zeros', () => {
    expect(moneyDigits('15,000')).toBe('15000');
    expect(moneyDigits('00120x')).toBe('120');
    expect(moneyDigits('0')).toBe('0');
    expect(moneyDigits('abc')).toBe('');
  });
});

describe('phone', () => {
  it('spaces a stored number and strips +255 for the input box', () => {
    expect(formatPhone('+255712345678')).toBe('+255 712 345 678');
    expect(localPhone('+255712345678')).toBe('712345678');
  });
});
