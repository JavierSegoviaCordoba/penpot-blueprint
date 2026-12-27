import type { ScreenData } from '../format';
import { boardOf, type File, type Layer, seenOf } from './file';

/** Wider than this, a board is for a window and not for a phone. */
export const wideFrom = 600;

/** What a board is. If nobody said it, it is a page with the name and the width of the board. */
export function screenOf(file: File, layer: Layer): ScreenData {
  const said = seenOf(file, layer).data.screen;
  if (said) return said;
  const width = boardOf(file, layer)?.width ?? 0;
  return { name: layer.name, size: width < wideFrom ? 'narrow' : 'wide', opens: 'page' };
}
