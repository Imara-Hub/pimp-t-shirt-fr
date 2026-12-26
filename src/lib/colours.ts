import type { Language } from '@/lib/i18n/i18n';
import { colourKey } from '@/lib/validation/catalogue';

export interface ShirtColour {
  /** Stored and sent to the online shop as written here. */
  name: string;
  /** Shown when the app is in Swahili. The online shop has the same list for its Swahili pages. */
  sw: string;
  hex: string;
}

/** The t-shirt colours to pick from. A colour not here can still be typed in, with its swatch picked by hand. */
export const SHIRT_COLOURS: readonly ShirtColour[] = [
  { name: 'Black', sw: 'Nyeusi', hex: '#111111' },
  { name: 'White', sw: 'Nyeupe', hex: '#FFFFFF' },
  { name: 'Off white', sw: 'Nyeupe hafifu', hex: '#F5F1E8' },
  { name: 'Cream', sw: 'Krimu', hex: '#F3E5C0' },
  { name: 'Beige', sw: 'Beji', hex: '#D8C3A5' },
  { name: 'Khaki', sw: 'Kaki', hex: '#BDB07A' },
  { name: 'Light grey', sw: 'Kijivu hafifu', hex: '#C8C8C8' },
  { name: 'Grey', sw: 'Kijivu', hex: '#8E8E8E' },
  { name: 'Heather grey', sw: 'Kijivu mchanganyiko', hex: '#A7A9AC' },
  { name: 'Charcoal', sw: 'Kijivu iliyokolea', hex: '#36454F' },
  { name: 'Navy blue', sw: 'Bluu bahari', hex: '#1F2A44' },
  { name: 'Royal blue', sw: 'Bluu ya kifalme', hex: '#2851A3' },
  { name: 'Blue', sw: 'Bluu', hex: '#1E63C4' },
  { name: 'Sky blue', sw: 'Bluu ya anga', hex: '#87CEEB' },
  { name: 'Light blue', sw: 'Bluu hafifu', hex: '#ADD8E6' },
  { name: 'Turquoise', sw: 'Feruzi', hex: '#30B7B0' },
  { name: 'Teal', sw: 'Kijani-bluu', hex: '#00808C' },
  { name: 'Green', sw: 'Kijani', hex: '#2E8B57' },
  { name: 'Bottle green', sw: 'Kijani iliyokolea', hex: '#0B4D2C' },
  { name: 'Olive', sw: 'Kijani mzeituni', hex: '#6B6B2A' },
  { name: 'Mint', sw: 'Kijani hafifu', hex: '#A8E6CF' },
  { name: 'Lime', sw: 'Kijani limau', hex: '#A4D13A' },
  { name: 'Yellow', sw: 'Njano', hex: '#F7D117' },
  { name: 'Mustard', sw: 'Haradali', hex: '#D8A31A' },
  { name: 'Gold', sw: 'Dhahabu', hex: '#D4A017' },
  { name: 'Orange', sw: 'Machungwa', hex: '#F57C20' },
  { name: 'Red', sw: 'Nyekundu', hex: '#C62828' },
  { name: 'Maroon', sw: 'Nyekundu iliyokolea', hex: '#6D1A2A' },
  { name: 'Pink', sw: 'Waridi', hex: '#F4A6C1' },
  { name: 'Hot pink', sw: 'Waridi iliyokolea', hex: '#E8458B' },
  { name: 'Purple', sw: 'Zambarau', hex: '#6A3D9A' },
  { name: 'Lavender', sw: 'Zambarau hafifu', hex: '#C8B6E2' },
  { name: 'Brown', sw: 'Kahawia', hex: '#6F4E37' },
];

const BY_KEY = new Map(SHIRT_COLOURS.map((colour) => [colourKey(colour.name), colour]));

/** The listed colour with this name ("navy  BLUE" finds Navy blue), if it is one. */
export function listedColour(name: string): ShirtColour | undefined {
  return BY_KEY.get(colourKey(name));
}

/**
 * The swatch for a colour: its own, else the listed colour of that name, else the listed colour named by its
 * last word that is one ("Dark navy blue" → Blue), so a colour saved without a swatch still shows one.
 * Null only when nothing matches.
 */
export function colourHex(name: string, hex?: string | null): string | null {
  if (hex) return hex;
  const listed = listedColour(name);
  if (listed) return listed.hex;
  const words = colourKey(name).split('-').filter(Boolean);
  for (let start = 1; start < words.length; start++) {
    const match = BY_KEY.get(words.slice(start).join('-'));
    if (match) return match.hex;
  }
  for (const word of [...words].reverse()) {
    const match = BY_KEY.get(word);
    if (match) return match.hex;
  }
  return null;
}

/** How a colour reads in the app's language: Swahili for a listed colour, otherwise as it was typed. */
export function colourLabel(name: string, language: Language): string {
  const listed = listedColour(name);
  return listed && language === 'sw' ? listed.sw : name;
}
