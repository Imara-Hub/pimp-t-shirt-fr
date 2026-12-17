import { describe, expect, it } from 'vitest';
import { actorLabel } from '../labels';

describe('actorLabel', () => {
  it('shows the backend SYSTEM marker as "System"', () => {
    expect(actorLabel('SYSTEM')).toBe('System');
  });

  it('keeps a person’s name', () => {
    expect(actorLabel('Neema Mushi')).toBe('Neema Mushi');
  });
});
