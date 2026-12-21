import { describe, expect, it } from 'vitest';
import { en } from '../i18n/en';
import { findPage, isActive, navItemsFor } from '../navigation';

const labels = (role: Parameters<typeof navItemsFor>[0]) => navItemsFor(role).map((item) => en[item.label]);

/** The English name of the page at `pathname`, or null. */
const pageName = (pathname: string) => {
  const page = findPage(pathname);
  return page ? en[page.label] : null;
};

describe('navItemsFor', () => {
  it('gives the Owner every page', () => {
    expect(labels('OWNER')).toEqual([
      'Dashboard', 'Reports', 'Sales', 'Print orders', 'Shifts', 'Customers', 'Production',
      'Products', 'Print prices & fees', 'Stock levels', 'Stock history', 'Staff', 'Activity', 'Settings',
    ]);
  });

  it('leaves out the pages a role may not open', () => {
    expect(labels('MANAGER')).toEqual([
      'Dashboard', 'Reports', 'Sales', 'Print orders', 'Shifts', 'Customers', 'Production',
      'Products', 'Print prices & fees', 'Stock levels', 'Stock history', 'Settings',
    ]);
    expect(labels('CASHIER')).toEqual(['Dashboard', 'Sell', 'Sales', 'Print orders', 'Customers', 'Stock levels', 'Settings']);
    expect(labels('PRINT_OPERATOR')).toEqual(['Dashboard', 'Production', 'Stock levels', 'Settings']);
  });
});

describe('findPage', () => {
  it('finds the page for an address, including pages under it', () => {
    expect(pageName('/products')).toBe('Products');
    expect(pageName('/audit/anything')).toBe('Activity');
    expect(pageName('/')).toBe('Dashboard');
    expect(isActive('/', '/products')).toBe(false);
    expect(isActive('/stock', '/stock-history')).toBe(false);
    expect(pageName('/stock-history')).toBe('Stock history');
  });
});
