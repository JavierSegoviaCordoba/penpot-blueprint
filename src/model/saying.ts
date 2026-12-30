import type { Piece, Words } from '../format';
import { type File, type Layer, seenOf, sourceOf, translationsOf } from './file';
import { formsOf, type Segment, segmentsOf, templateOf } from './pieces';
import { isPlural } from './plurals';

/** Some words, and the place in the text of the design of the letter whose look they have. */
export interface Run {
  text: string;
  like: number;
}

/** Why a text stays as the design has it. */
export type Unsaid =
  'undecided' | 'without-key' | 'key-is-gone' | 'not-translated' | 'changed' | 'unknown-piece';

/** What a text says in a language, or why it says nothing there. */
export type Saying = { id: string } & ({ runs: Run[] } | { left: Unsaid; key?: string });

/** The languages that some string of the file, or of its libraries, can have. */
export function languagesOf(file: File): string[] {
  const inLibraries = file.libraries.flatMap(({ all }) => Object.values(all).flatMap(Object.keys));
  return [...new Set([...file.languages, ...inLibraries])];
}

/** All the texts of the file in that language, but the ones that the app puts. */
export const sayIn = (file: File, language: string): Saying[] =>
  [...file.layers.values()].flatMap((layer) => sayingOf(file, layer, language) ?? []);

export function sayingOf(file: File, layer: Layer, language: string): Saying | undefined {
  if (layer.kind !== 'text' || !layer.words.trim()) return;
  const { id, words } = layer;
  const { text } = seenOf(file, layer).data;
  if (!text) return { id, left: 'undecided' };
  if (text.kind === 'data') return;
  const { key, pieces } = text;
  if (!key) return { id, left: 'without-key' };
  const all = translationsOf(file, key);
  if (!all) return { id, left: 'key-is-gone', key };
  const now = all[language];
  if (!formsOf(now).some(Boolean)) return { id, left: 'not-translated', key };
  // A translation of other words is not the one of these.
  const source = formsOf(all[sourceOf(file)]).filter(Boolean);
  if (source.length && !source.includes(templateOf(words, pieces))) {
    return { id, left: 'changed', key };
  }
  const runs = runsOf(formFor(language, now, pieces), segmentsOf(words, pieces));
  return runs ? { id, runs } : { id, left: 'unknown-piece', key };
}

/** The form of the number that the design shows: the first one that is said to be it, or that looks so. */
function formFor(language: string, words: Words, pieces: Piece[] = []): string {
  if (!isPlural(words)) return words;
  const isWhole = ({ words }: Piece) => /^\d+$/.test(words);
  const count =
    pieces.find((piece) => piece.number) ?? pieces.find((piece) => piece.data && isWhole(piece));
  const form =
    count && isWhole(count) && new Intl.PluralRules(language).select(Number(count.words));
  return (form && words[form]) || words.other;
}

/** The translation with the data of the design in its place, each part as its words in the design. */
function runsOf(template: string, segments: Segment[]): Run[] | undefined {
  const plain = segments.find((segment) => !segment.piece)?.start ?? 0;
  const runs: Run[] = [];
  const add = (text: string, like: number) => text && runs.push({ text, like });
  let at = 0;
  for (const found of template.matchAll(/\{(\w+)\}|<(\w+)>(.*?)<\/\2>/gs)) {
    const [whole, data, words, inside] = found;
    const segment = segments.find(({ piece }) => piece?.name === (data ?? words));
    if (!segment) return;
    add(template.slice(at, found.index), plain);
    add(data ? segment.text : inside, segment.start);
    at = found.index + whole.length;
  }
  add(template.slice(at), plain);
  return runs;
}
