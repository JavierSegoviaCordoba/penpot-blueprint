import type { Document } from '../format';
import { type File, seenOf } from './file';

/** The whole file as the JSON that other programs read. */
export function documentOf(file: File): Document {
  const layers: Document['layers'] = {};
  for (const layer of file.layers.values()) {
    const { data, own } = seenOf(file, layer);
    if (own.size) layers[layer.id] = Object.fromEntries([...own].map((part) => [part, data[part]]));
  }
  const strings = Object.fromEntries(
    Object.entries(file.strings).sort(([a], [b]) => a.localeCompare(b)),
  );
  return { version: 1, languages: file.languages, strings, layers };
}
