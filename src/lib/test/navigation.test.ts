import { describe, expect, it } from 'vitest';
import { findPage, isActive, navGroupsFor } from '../navigation';

const labels = (role: Parameters<typeof navGroupsFor>[0]) =>
  navGroupsFor(role).map((group) => `${group.label}: ${group.items.map((item) => item.label).join(', ')}`);

describe('navGroupsFor', () => {
  it('gives the Owner every group', () => {
    expect(labels('OWNER')).toEqual([
      'Overview: Dashboard, Reports',
      'Sales: Sell, Sales, Print orders, My shift, Shifts, Customers',
      'Workshop: Production',
      'Catalogue: Products, Print prices & fees',
      'Stock: Stock levels, Stock history',
      'Admin: Staff, Audit log',
    ]);
  });

  it('drops groups a role has no pages in', () => {
    expect(labels('MANAGER')).toEqual([
      'Overview: Dashboard, Reports',
      'Sales: Sell, Sales, Print orders, My shift, Shifts, Customers',
      'Workshop: Production',
      'Catalogue: Products, Print prices & fees',
      'Stock: Stock levels, Stock history',
    ]);
    expect(labels('CASHIER')).toEqual(['Overview: Dashboard', 'Sales: Sell, Sales, Print orders, My shift, Customers', 'Stock: Stock levels']);
    expect(labels('PRINT_OPERATOR')).toEqual(['Overview: Dashboard', 'Workshop: Production', 'Stock: Stock levels']);
  });
});

describe('findPage', () => {
  it('finds the group and page for an address, including pages under it', () => {
    expect(findPage('/products')?.group).toBe('Catalogue');
    expect(findPage('/audit/anything')?.item.label).toBe('Audit log');
    expect(findPage('/')?.item.label).toBe('Dashboard');
    expect(isActive('/', '/products')).toBe(false);
    expect(isActive('/stock', '/stock-history')).toBe(false);
    expect(findPage('/stock-history')?.item.label).toBe('Stock history');
  });
});
