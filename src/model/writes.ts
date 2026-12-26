import type { Write } from '../bridge/messages';
import {
  encodePart,
  type FixedText,
  fileKeys,
  type LayerData,
  type Part,
  type Translations,
  type Words,
} from '../format';
import { type File, type Layer, seenOf, sourceOf } from './file';
import { mainForm } from './plurals';

const onFile = (file: File, key: string, value: unknown): Write => ({
  target: 'file',
  key,
  value: value === undefined ? null : JSON.stringify(value),
  was: file.raw.data[key] || null,
});

const onLayer = (layer: Layer, part: Part, value: string | null): Write => ({
  target: layer.id,
  key: part,
  value,
  was: layer.data[part] || null,
});

export const setPart = <P extends Part>(layer: Layer, part: P, value: LayerData[P]): Write[] => [
  onLayer(layer, part, encodePart(layer.id, value)),
];

/** The layer is again as its component. */
export const resetPart = (layer: Layer, part: Part): Write[] => [onLayer(layer, part, null)];

const setString = (file: File, key: string, value: Translations | undefined): Write =>
  onFile(file, fileKeys.string(key), value);

export const setLanguages = (file: File, languages: string[]): Write[] => [
  onFile(file, fileKeys.languages, languages),
];

export const setWords = (file: File, key: string, language: string, words: Words): Write[] => [
  setString(file, key, { ...file.strings[key], [language]: words }),
];

/**
 * A layer says a string. A new one starts with the words of the layer, or takes the translations of the
 * old one when nobody else says it.
 */
export function chooseKey(file: File, layer: Layer, text: FixedText, template: string): Write[] {
  const before = seenOf(file, layer).data.text;
  const old = before?.kind === 'fixed' ? before.key : '';
  const writes = setPart(layer, 'text', text);
  const exists = file.strings[text.key] || file.libraries.some((library) => library.all[text.key]);
  const alone =
    !!old && old !== text.key && !!file.strings[old] && !isSaidByOthers(file, old, layer);
  if (text.key && !exists) {
    const words = { ...(alone ? file.strings[old] : {}) };
    if (!mainForm(words[sourceOf(file)]) || !alone) words[sourceOf(file)] = template;
    writes.push(setString(file, text.key, words));
  }
  if (alone) writes.push(setString(file, old, undefined));
  return writes;
}

/** Some other layer says it, also inside a component. */
export function isSaidByOthers(file: File, key: string, layer: Layer): boolean {
  for (const other of file.layers.values()) {
    if (other.id === layer.id) continue;
    const { text } = seenOf(file, other).data;
    if (text?.kind === 'fixed' && text.key === key) return true;
  }
  return false;
}

/** Several strings become one, with all of their translations. The layers that said the others say it. */
export function mergeKeys(file: File, keep: string, drop: string[]): Write[] {
  const words: Translations = {};
  for (const key of [...drop, keep]) {
    for (const [language, said] of Object.entries(file.strings[key] ?? {})) {
      if (mainForm(said)) words[language] = said;
    }
  }
  return [
    setString(file, keep, words),
    ...drop.map((key) => setString(file, key, undefined)),
    ...moveLayers(file, drop, keep),
  ];
}

export function renameKey(file: File, from: string, to: string): Write[] {
  return [
    setString(file, to, file.strings[from]),
    setString(file, from, undefined),
    ...moveLayers(file, [from], to),
  ];
}

function moveLayers(file: File, from: string[], to: string): Write[] {
  const writes: Write[] = [];
  for (const layer of file.layers.values()) {
    const { data, own } = seenOf(file, layer);
    if (!own.has('text') || data.text?.kind !== 'fixed' || !from.includes(data.text.key)) continue;
    writes.push(...setPart(layer, 'text', { ...data.text, key: to }));
  }
  return writes;
}
