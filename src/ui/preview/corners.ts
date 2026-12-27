const bottom = /border-end-(start|end)-radius/g;

/** Penpot 2.20 gives in its CSS the bottom right corner as the left one, and the left one as the right one. */
export const withItsCorners = (css: string) =>
  css.replace(bottom, (_, side) => `border-end-${side === 'start' ? 'end' : 'start'}-radius`);
