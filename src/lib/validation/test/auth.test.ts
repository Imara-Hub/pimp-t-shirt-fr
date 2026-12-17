import { describe, expect, it } from 'vitest';
import { loginSchema, phoneSchema, signupSchema } from '../auth';

describe('phoneSchema (same rules as the backend)', () => {
  it.each(['0712345678', '712345678', '255712345678', '+255 712-345 678', '+255 0712 345 678'])(
    'accepts %s as +255712345678',
    (input) => {
      expect(phoneSchema.parse(input)).toBe('+255712345678');
    },
  );

  it.each(['12345', '0812345678', '+254712345678'])('rejects %j as not valid', (input) => {
    expect(phoneSchema.safeParse(input).error?.issues[0]?.message).toBe('Enter a valid phone number');
  });

  it.each(['', '   '])('says %j is required', (input) => {
    expect(phoneSchema.safeParse(input).error?.issues[0]?.message).toBe('Phone number is required');
  });
});

describe('loginSchema', () => {
  const login = (pin: string, pinLength: 4 | 6) => loginSchema.safeParse({ phone: '0712345678', pin, pinLength });

  it('needs exactly the chosen number of digits', () => {
    expect(login('1234', 4).success).toBe(true);
    expect(login('123456', 6).success).toBe(true);
    expect(login('1234', 6).success).toBe(false);
    expect(login('123', 4).success).toBe(false);
  });

  it('says how many digits are missing', () => {
    expect(login('12', 6).error?.issues[0]).toMatchObject({ path: ['pin'], message: 'Enter all 6 digits of the PIN' });
  });

  it('only allows 4 or 6 digit PINs', () => {
    expect(loginSchema.safeParse({ phone: '0712345678', pin: '12345', pinLength: 5 }).success).toBe(false);
  });
});

describe('signupSchema', () => {
  const valid = { name: '  Neema  ', phone: '0712345678', pin: '1234', confirmPin: '1234', pinLength: 4 } as const;

  it('accepts a valid owner and trims the name', () => {
    expect(signupSchema.parse(valid)).toEqual({ ...valid, name: 'Neema', phone: '+255712345678' });
  });

  it('needs a name', () => {
    expect(signupSchema.safeParse({ ...valid, name: '   ' }).success).toBe(false);
  });

  it('needs matching PINs', () => {
    const result = signupSchema.safeParse({ ...valid, confirmPin: '4321' });
    expect(result.error?.issues[0]).toMatchObject({ path: ['confirmPin'], message: 'PINs do not match' });
  });
});
