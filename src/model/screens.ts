import type { ScreenData } from '../format';
import { type File, type Layer, seenOf } from './file';

/** Wider than this, a board is for a window and not for a phone. */
export const wideFrom = 600;

/** What a board is, or what is proposed if nobody has said it: a page with its name and its width. */
export function screenOf(file: File, layer: Layer): ScreenData {
  const said = seenOf(file, layer).data.screen;
  if (said) return said;
  const width = file.raw.boards.find(({ id }) => id === layer.id)?.width ?? 0;
  return { name: layer.name, size: width < wideFrom ? 'narrow' : 'wide', opens: 'page' };
}
