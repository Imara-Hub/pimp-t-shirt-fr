import { describe, expect, it } from 'vitest';
import { canOpen } from '../access';

describe('page access', () => {
  it('opens each page only to its roles', () => {
    expect(canOpen('OWNER', '/staff')).toBe(true);
    expect(canOpen('MANAGER', '/staff')).toBe(false);
    expect(canOpen('MANAGER', '/products')).toBe(true);
    expect(canOpen('MANAGER', '/audit')).toBe(false);
    expect(canOpen('CASHIER', '/pricing')).toBe(false);
    expect(canOpen('PRINT_OPERATOR', '/')).toBe(true);
    expect(canOpen('CASHIER', '/stock')).toBe(true);
    expect(canOpen('CASHIER', '/customers')).toBe(true);
    expect(canOpen('PRINT_OPERATOR', '/customers')).toBe(false);
    expect(canOpen('CASHIER', '/sell')).toBe(true);
    expect(canOpen('CASHIER', '/shifts')).toBe(false);
    expect(canOpen('PRINT_OPERATOR', '/sell')).toBe(false);
    expect(canOpen('CASHIER', '/stock-history')).toBe(false);
    expect(canOpen('MANAGER', '/stock-history')).toBe(true);
  });
});
