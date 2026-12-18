import { describe, expect, it } from 'vitest';
import { translatorFor } from '@/lib/i18n/i18n';
import { actorLabel } from '../labels';

const t = translatorFor('en');

describe('actorLabel', () => {
  it('shows the backend SYSTEM marker as "System"', () => {
    expect(actorLabel(t, 'SYSTEM')).toBe('System');
  });

  it('keeps a person’s name', () => {
    expect(actorLabel(t, 'Neema Mushi')).toBe('Neema Mushi');
  });
});
