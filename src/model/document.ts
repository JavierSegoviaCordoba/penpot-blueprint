import type { Write } from '../bridge/messages';
import { type Document, type LayerData, type Part, partNames } from '../format';
import { type File, type Layer, seenOf } from './file';
import { resetPart, setLanguages, setPart, setString } from './writes';

/** The whole file as the JSON that other programs read. */
export function documentOf(file: File): Document {
  const layers: Document['layers'] = {};
  for (const layer of file.layers.values()) {
    if (seenOf(file, layer).own.size) layers[layer.id] = saidOf(file, layer);
  }
  const strings = Object.fromEntries(
    Object.entries(file.strings).sort(([a], [b]) => a.localeCompare(b)),
  );
  return { version: 1, languages: file.languages, strings, layers };
}

/** What a layer says by itself, and not because of its component. */
export function saidOf(file: File, layer: Layer): LayerData {
  const { data, own } = seenOf(file, layer);
  return Object.fromEntries([...own].map((part) => [part, data[part]]));
}

/**
 * What has to be written so that the file says the same as a document.
 *
 * Each layer and each string of the document ends exactly as there: what they do not have there is taken
 * away. The ones that the document does not have stay, unless it is the `whole` file.
 */
export function writesTo(file: File, document: Document, whole = false): Write[] {
  const writes: Write[] = [];
  if (!same(document.languages, file.languages))
    writes.push(...setLanguages(file, document.languages));
  for (const [key, words] of Object.entries(document.strings)) {
    if (!same(words, file.strings[key])) writes.push(setString(file, key, words));
  }
  for (const [id, says] of Object.entries(document.layers)) {
    const layer = file.layers.get(id);
    if (layer) writes.push(...layerTo(file, layer, says));
  }
  if (!whole) return writes;
  for (const key of Object.keys(file.strings)) {
    if (!Object.hasOwn(document.strings, key)) writes.push(setString(file, key, undefined));
  }
  for (const layer of file.layers.values()) {
    if (!Object.hasOwn(document.layers, layer.id)) writes.push(...layerTo(file, layer, {}));
  }
  return writes;
}

function layerTo(file: File, layer: Layer, says: LayerData): Write[] {
  const said = saidOf(file, layer);
  return partNames.flatMap((part: Part) => {
    if (says[part] !== undefined) {
      return same(says[part], said[part]) ? [] : setPart(layer, part, says[part]);
    }
    return said[part] === undefined ? [] : resetPart(layer, part);
  });
}

/** The order of the keys of an object does not matter. */
const same = (a: unknown, b: unknown) => sorted(a) === sorted(b);
const sorted = (value: unknown) =>
  JSON.stringify(value, (_, inside) =>
    inside && typeof inside === 'object' && !Array.isArray(inside)
      ? Object.fromEntries(Object.entries(inside).sort(([a], [b]) => (a < b ? -1 : 1)))
      : inside,
  );
