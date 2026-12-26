import type { Paint } from '../bridge/messages';
import type { File } from './file';
import { segmentsOf } from './pieces';

/** The words that have their own tokens, in all the texts of the file. */
export function paintsOf(file: File): Paint[] {
  const paints: Paint[] = [];
  for (const layer of file.layers.values()) {
    const text = file.seen.get(layer.id)?.data.text;
    if (layer.kind !== 'text' || text?.kind !== 'fixed') continue;
    const ranges = segmentsOf(layer.words, text.pieces).flatMap(({ start, end, piece }) => {
      if (!piece) return [];
      const { color, weight, typography } = piece;
      return color || weight || typography ? [{ start, end, color, weight, typography }] : [];
    });
    if (ranges.length) paints.push({ layer: layer.id, words: layer.words, ranges });
  }
  return paints;
}
