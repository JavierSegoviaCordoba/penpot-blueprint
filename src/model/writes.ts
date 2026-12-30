import type { Write } from '../bridge/messages';
import {
  encodePart,
  type FixedText,
  type Piece,
  fileKeys,
  type LayerData,
  type Part,
  type Translations,
  type Words,
} from '../format';
import { type File, isWhole, type Layer, seenOf, sourceOf } from './file';
import { suggestKey } from './keys';
import { templateOf } from './pieces';
import { isPlural, mainForm, toPlural } from './plurals';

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

export const setString = (file: File, key: string, value: Translations | undefined): Write =>
  onFile(file, fileKeys.string(key), value);

export const setLanguages = (file: File, languages: string[]): Write[] => [
  onFile(file, fileKeys.languages, languages),
];

export const setWords = (file: File, key: string, language: string, words: Words): Write[] => [
  setString(file, key, { ...file.strings[key], [language]: words }),
];

/** A string has a form for each kind of number, or only one text. */
export function setPlural(file: File, key: string, on: boolean): Write[] {
  const said = file.strings[key] ?? {};
  const words = file.languages.map((language) => [
    language,
    on ? toPlural(language, said[language]) : mainForm(said[language]),
  ]);
  return [setString(file, key, { ...said, ...Object.fromEntries(words) })];
}

/**
 * Other pieces for a text. Its string says them too, and so do the layers with the same string and the
 * same words: a string cannot have two forms. A key that was only proposed follows the new words.
 */
export function setPieces(file: File, layer: Layer, text: FixedText, pieces: Piece[]): Write[] {
  const before = templateOf(layer.words, text.pieces);
  const now = templateOf(layer.words, pieces);
  const others = layersThatSay(file, text.key).filter(
    (other) => other.id !== layer.id && other.words === layer.words,
  );
  const proposed =
    isWhole(file) &&
    !others.length &&
    text.key &&
    text.key === suggestKey(file, layer, before, text.key);
  const key = proposed ? suggestKey(file, layer, now, text.key) : text.key;
  const { pieces: _, ...rest } = text;
  const next: FixedText = { ...rest, key, ...(pieces.length > 0 && { pieces }) };
  const writes = [layer, ...others].flatMap((one) => setPart(one, 'text', next));
  const said = file.strings[text.key];
  if (!said) return writes;
  const source = sourceOf(file);
  const words = isPlural(said[source]) ? said : { ...said, [source]: now };
  if (key !== text.key) writes.push(setString(file, text.key, undefined));
  if (key !== text.key || words !== said) writes.push(setString(file, key, words));
  return writes;
}

/** The layers that say a string by themselves, and not because of their component. */
function layersThatSay(file: File, key: string): Layer[] {
  if (!key) return [];
  return [...file.layers.values()].filter((layer) => {
    const { data, own } = seenOf(file, layer);
    return own.has('text') && data.text?.kind === 'fixed' && data.text.key === key;
  });
}

/**
 * A layer says a string. A new one starts with the words of the layer, or is the old one with another
 * name when nobody else says it. An old one that is not said any more stays: a person takes it away.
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
  if (text.key && !exists && alone && isWhole(file)) writes.push(setString(file, old, undefined));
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

/** The strings that no layer says. While some page is not read, nobody knows it. */
export function unsaidKeys(file: File): string[] {
  if (!isWhole(file)) return [];
  const said = new Set<string>();
  for (const { data } of file.seen.values())
    if (data.text?.kind === 'fixed') said.add(data.text.key);
  return Object.keys(file.strings).filter((key) => !said.has(key));
}

/** What changes a key everywhere has to know all the layers that say it. */
function askWhole(file: File) {
  if (!isWhole(file)) throw new Error('Some pages are not read yet, and they can say that key');
}

/** Several strings become one, with all of their translations. The layers that said the others say it. */
export function mergeKeys(file: File, keep: string, drop: string[]): Write[] {
  askWhole(file);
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
  askWhole(file);
  return [
    setString(file, to, file.strings[from]),
    setString(file, from, undefined),
    ...moveLayers(file, [from], to),
  ];
}

function moveLayers(file: File, from: string[], to: string): Write[] {
  return from
    .flatMap((key) => layersThatSay(file, key))
    .flatMap((layer) => {
      const { text } = seenOf(file, layer).data;
      return text?.kind === 'fixed' ? setPart(layer, 'text', { ...text, key: to }) : [];
    });
}
