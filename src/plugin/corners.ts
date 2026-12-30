import { isUpTo } from './version';

const bottom = /border-end-(start|end)-radius/g;

/**
 * Penpot 2.20 gives in its CSS the bottom right corner as the left one, and the left one as the right one.
 *
 * TODO: take it away when https://github.com/penpot/penpot/issues/14111 is closed
 */
export const withItsCorners = (css: string) =>
  isUpTo(2, 20)
    ? css.replace(bottom, (_, side) => `border-end-${side === 'start' ? 'end' : 'start'}-radius`)
    : css;
