import type { Board, RawFile, RawLayer, RawOrigin, Token } from '../bridge/messages';
import {
  decode,
  decodeLayer,
  defaultLanguages,
  type Fault,
  fileKeys,
  Languages,
  type LayerRead,
  ScreenEntry,
  screenIdOf,
  stringKeyOf,
  type Translations,
  Translations as TranslationsSchema,
} from '../format';
import { type Seen, see } from './see';

export interface Layer extends RawLayer {
  read: LayerRead;
  /** It is a whole board of its page, so it can be a screen. */
  top?: true;
  /** It is in a board that is not a screen, and not in a component there: nobody makes it. */
  aside?: true;
}
export interface Origin extends RawOrigin {
  read: LayerRead;
}

export interface Strings {
  /** Where they are. */
  owner: { id: string; name: string };
  all: Record<string, Translations>;
}

export interface FileFault extends Fault {
  /** The library that has it. Without it, it is this file. */
  library?: string;
}

/** The file with its data understood. It is made again after each change, and nobody changes it. */
export interface File {
  raw: RawFile;
  layers: Map<string, Layer>;
  /** The ones that are screens. */
  boards: Board[];
  /** The ones that nobody has said if they are a screen. */
  undecided: Board[];
  tokens: Token[];
  languages: string[];
  strings: Record<string, Translations>;
  /** The strings of the libraries, which are only read here. */
  libraries: Strings[];
  faults: FileFault[];
  seen: Map<string, Seen>;
  /** The variants of each component that has them, by the id of the board that they are in. */
  sets: Map<string, Layer[]>;
  /** The screens of other files, listed in this one or in a library, by the id of their board. */
  elsewhere: Map<string, ScreenEntry>;
  /** The layers of the screens that say each string. */
  uses: Map<string, Layer[]>;
}

export function readFile(raw: RawFile): File {
  const faults: FileFault[] = [];
  const layers = new Map(raw.layers.map((l) => [l.id, { ...l, read: decodeLayer(l.data) }]));
  const origins = new Map<string, Origin>(
    raw.origins.map((o) => [o.id, { ...o, read: decodeLayer(o.data) }]),
  );
  for (const layer of layers.values()) origins.set(layer.id, layer);

  const screenIn = ({ id }: Board) => {
    const board = layers.get(id);
    return board && see(board, origins).data.screen;
  };
  const boards = raw.boards.filter((board) => !layers.has(board.id) || screenIn(board));
  const undecided = raw.boards.filter(
    (board) => layers.has(board.id) && screenIn(board) === undefined,
  );
  leaveAside(raw.boards, boards, layers);

  const seen = new Map<string, Seen>();
  const uses = new Map<string, Layer[]>();
  for (const layer of layers.values()) {
    const what = see(layer, origins);
    seen.set(layer.id, what);
    const { text } = what.data;
    if (!layer.screen || layer.kind !== 'text' || text?.kind !== 'fixed' || !text.key) continue;
    uses.set(text.key, [...(uses.get(text.key) ?? []), layer]);
  }

  return {
    raw,
    layers,
    boards,
    undecided,
    tokens: raw.tokens,
    languages: languagesOf(raw.data[fileKeys.languages], faults),
    strings: stringsOf(raw.data, faults),
    libraries: raw.libraries.map(({ id, name, data }) => ({
      owner: { id, name },
      all: stringsOf(data, faults, name),
    })),
    faults,
    seen,
    uses,
    sets: Map.groupBy(
      [...layers.values()].filter((layer) => layer.set && isMain(layer)),
      (layer) => layer.set,
    ),
    elsewhere: elsewhereOf(raw, faults),
  };
}

/** A board that is not a screen has icons or notes, and what is in it is of no screen. */
function leaveAside(all: Board[], screens: Board[], layers: Map<string, Layer>) {
  const others = new Set(all.filter((board) => !screens.includes(board)).map(({ id }) => id));
  for (const { id } of all) {
    const board = layers.get(id);
    if (board) board.top = true;
  }
  if (!others.size) return;
  for (const layer of layers.values()) {
    if (!layer.screen || !others.has(layer.screen)) continue;
    layer.screen = null;
    const inMain = layer.component && !layer.origins.length;
    if (!inMain) layer.aside = true;
  }
}

function languagesOf(text: string | undefined, faults: Fault[]): string[] {
  if (!text) return defaultLanguages;
  const read = decode(Languages, text);
  if ('value' in read) return read.value;
  faults.push({ key: fileKeys.languages, why: read.fault });
  return defaultLanguages;
}

function stringsOf(
  data: Record<string, string>,
  faults: FileFault[],
  library?: string,
): Record<string, Translations> {
  const strings: Record<string, Translations> = {};
  for (const [key, text] of Object.entries(data)) {
    const name = stringKeyOf(key);
    if (!name || !text) continue;
    const read = decode(TranslationsSchema, text);
    if ('value' in read) strings[name] = read.value;
    else faults.push({ key, why: read.fault, library });
  }
  return strings;
}

function elsewhereOf(
  { data, libraries, id }: RawFile,
  faults: FileFault[],
): Map<string, ScreenEntry> {
  const screens = new Map<string, ScreenEntry>();
  for (const { name, data: from } of [{ name: undefined, data }, ...libraries]) {
    for (const [key, text] of Object.entries(from)) {
      const board = screenIdOf(key);
      if (!board || !text) continue;
      const read = decode(ScreenEntry, text);
      if ('fault' in read) faults.push({ key, why: read.fault, library: name });
      else if (read.value.file !== id) screens.set(board, read.value);
    }
  }
  return screens;
}

export const seenOf = (file: File, layer: Layer): Seen => file.seen.get(layer.id)!;
/** The layer that is a component, and not one of its copies. */
export const isMain = (layer: Layer) => layer.root && !layer.origins.length;
export const usesOf = (file: File, key: string): Layer[] => file.uses.get(key) ?? [];
export const boardOf = (file: File, layer: Layer) => file.boards.find((b) => b.id === layer.screen);
/** A board that is a screen, or that can be one: nobody has said that it is not. */
export const destinationOf = (file: File, id: string) =>
  [...file.boards, ...file.undecided].find((board) => board.id === id);
/** A string that is written, here or in a library, and cannot be read. */
export const isBroken = (file: File, key: string) =>
  file.faults.some((fault) => stringKeyOf(fault.key) === key);
/** What some page says is not known, so nothing can be said of the whole file. */
export const isWhole = (file: File) => file.raw.unread === 0;
export const sourceOf = (file: File) => file.languages[0];

/** What a string says, here or in a library. */
export function translationsOf(file: File, key: string): Translations | undefined {
  return file.strings[key] ?? libraryOf(file, key)?.all[key];
}

/** The library that has a string that this file has not. */
export function libraryOf(file: File, key: string): Strings | undefined {
  return file.strings[key] ? undefined : file.libraries.find((library) => library.all[key]);
}
