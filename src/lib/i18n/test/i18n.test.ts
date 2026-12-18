import { describe, expect, it } from 'vitest';
import { en } from '../en';
import { translate, translateServer } from '../i18n';
import { sw } from '../sw';

describe('translate', () => {
  it('fills in the values in either language', () => {
    expect(translate('en', 'sell.complete', { amount: 'TZS 36,000' })).toBe('Complete sale · TZS 36,000');
    expect(translate('sw', 'sell.complete', { amount: 'TZS 36,000' })).toBe('Kamilisha mauzo · TZS 36,000');
    expect(translate('sw', 'nav.sell')).toBe('Uza');
  });

  it('uses the same placeholders in Swahili as in English', () => {
    const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      expect(placeholders(sw[key]), key).toEqual(placeholders(en[key]));
    }
  });

  it('translates known server messages and leaves the rest as sent', () => {
    expect(translateServer('sw', 'Invalid phone number or PIN.')).toBe('Namba ya simu au PIN si sahihi.');
    expect(translateServer('sw', 'Something new.')).toBe('Something new.');
    expect(translateServer('en', 'Invalid phone number or PIN.')).toBe('Invalid phone number or PIN.');
  });
});
