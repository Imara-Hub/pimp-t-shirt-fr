import { describe, expect, it } from 'vitest';
import { colourHex } from '../colours';

describe('colourHex', () => {
  it('keeps a colour its own swatch', () => {
    expect(colourHex('Red', '#AA0000')).toBe('#AA0000');
  });

  it('gives a colour saved without a swatch the listed one of its name, however typed', () => {
    expect(colourHex('Navy blue', null)).toBe('#1F2A44');
    expect(colourHex('  NAVY-BLUE ')).toBe('#1F2A44');
  });

  it('falls back to a listed colour named in it, longest ending first', () => {
    expect(colourHex('Dark navy blue')).toBe('#1F2A44');
    expect(colourHex('Bright red stripe')).toBe('#C62828');
  });

  it('gives none to a name with no listed colour in it', () => {
    expect(colourHex('Camouflage')).toBeNull();
  });
});
