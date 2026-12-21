/**
 * Room for an iPhone's notch and home bar, and the rounded corners of phones and tablets, when the app is drawn to
 * the screen's edges (viewport-fit=cover). Zero everywhere else.
 */
type Side = 'top' | 'right' | 'bottom' | 'left';

export function safe(side: Side): string {
  return `env(safe-area-inset-${side}, 0px)`;
}

/** `space` (a CSS length such as 1rem) plus the room on that side. */
export function plusSafe(space: string, side: Side): string {
  return `calc(${space} + ${safe(side)})`;
}

/** Padding on all four sides (`y` top and bottom, `x` the sides), each plus the room on that side. */
export function safePadding(y: string, x: string) {
  return {
    paddingTop: plusSafe(y, 'top'),
    paddingBottom: plusSafe(y, 'bottom'),
    paddingStart: plusSafe(x, 'left'),
    paddingEnd: plusSafe(x, 'right'),
  };
}

/**
 * Side padding of the shell's top bar and page, `base` on phones and `md` from tablets up, plus the notch's room.
 * From `lg` the sidebar sits on the left and takes that room itself.
 */
export function sidePadding(base: string, md: string) {
  return {
    paddingStart: { base: plusSafe(base, 'left'), md: plusSafe(md, 'left'), lg: md },
    paddingEnd: { base: plusSafe(base, 'right'), md: plusSafe(md, 'right') },
  };
}
