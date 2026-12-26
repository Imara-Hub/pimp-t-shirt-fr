import { describe, expect, it } from 'vitest';
import { baseEn, en } from '../en';
import { translate, translateMessage } from '../i18n';
import { activity } from '../messages/activity';
import { catalogue } from '../messages/catalogue';
import { dashboard } from '../messages/dashboard';
import { labels } from '../messages/labels';
import { printOrders } from '../messages/print-orders';
import { production } from '../messages/production';
import { reports } from '../messages/reports';
import { sales } from '../messages/sales';
import { shifts } from '../messages/shifts';
import { staff } from '../messages/staff';
import { install } from '../messages/install';
import { columns } from '../messages/columns';
import { stock } from '../messages/stock';
import { imports } from '../messages/imports';
import { sw } from '../sw';

describe('translate', () => {
  it('fills in the values in either language', () => {
    expect(translate('en', 'sell.complete', { amount: 'TZS 36,000' })).toBe('Complete sale · TZS 36,000');
    expect(translate('sw', 'sell.complete', { amount: 'TZS 36,000' })).toBe('Kamilisha mauzo · TZS 36,000');
    expect(translate('sw', 'nav.sell')).toBe('Uza');
  });

  it('defines every key once across the area files, so none silently replaces another', () => {
    const areas = [labels, production, activity, stock, catalogue, dashboard, reports, shifts, sales, printOrders, staff, columns, install, imports];
    const defined = Object.keys(baseEn).length + areas.reduce((sum, area) => sum + Object.keys(area.en).length, 0);
    expect(defined).toBe(Object.keys(en).length);
  });

  it('uses the same placeholders in Swahili as in English', () => {
    const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      expect(placeholders(sw[key]), key).toEqual(placeholders(en[key]));
    }
  });

  it('translates known messages, word for word or by pattern, and leaves the rest as sent', () => {
    expect(translateMessage('sw', 'That is not your current PIN.')).toBe('Hiyo si PIN yako ya sasa.');
    expect(translateMessage('sw', 'Enter all 6 digits of the PIN')).toBe('Weka tarakimu zote 6 za PIN');
    expect(translateMessage('sw', 'P-000001 is already paid in full.')).toBe('P-000001 imeshalipwa yote.');
    expect(translateMessage('sw', 'Something new.')).toBe('Something new.');
    expect(translateMessage('en', 'That is not your current PIN.')).toBe('That is not your current PIN.');
  });
});
