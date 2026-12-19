/**
 * One look for every box you type in or pick from: filled light grey with no edge, turning white with a blue ring
 * while in use.
 */
export const BOX_STYLE = {
  background: 'bg.muted',
  borderWidth: '1.5px',
  borderColor: 'transparent',
  borderRadius: 'lg',
  _hover: { borderColor: 'border' },
  _focusVisible: {
    background: 'bg',
    borderColor: 'brand.solid',
    outline: 'none',
    boxShadow: '0 0 0 3px var(--chakra-colors-brand-muted)',
  },
} as const;

/** The same ring as a focused box, for a dropdown while its list is open. */
export const OPEN_STYLE = BOX_STYLE._focusVisible;
