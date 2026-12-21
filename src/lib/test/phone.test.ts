import { describe, expect, it } from 'vitest';
import { formatPhone, groupPhone, localPhone, phoneDigits } from '../phone';

describe('phoneDigits', () => {
  it('keeps the 9 digits after +255, however the number is typed or pasted', () => {
    for (const typed of ['712345678', '0712345678', '0712 345 678', '+255 712 345 678', '255712345678', '+255-712-345-678']) {
      expect(phoneDigits(typed)).toBe('712345678');
    }
    expect(phoneDigits('7123456789')).toBe('712345678');
  });

  it('works key by key, including while +255 is being typed', () => {
    let value = '';
    for (const key of '+255712345678') value = phoneDigits(groupPhone(phoneDigits(value)) + key);
    expect(value).toBe('712345678');
  });
});

describe('groupPhone', () => {
  it('groups as 3 3 3, also part way through', () => {
    expect(groupPhone('712345678')).toBe('712 345 678');
    expect(groupPhone('7123')).toBe('712 3');
    expect(groupPhone('')).toBe('');
  });
});

describe('formatPhone and localPhone', () => {
  it('show a stored number', () => {
    expect(formatPhone('+255712345678')).toBe('+255 712 345 678');
    expect(localPhone('+255712345678')).toBe('712345678');
  });
});
