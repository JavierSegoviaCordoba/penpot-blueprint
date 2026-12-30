import type { RawFile, RawLayer, Write } from '../src/bridge/messages';
import { encodePart, type LayerData, type Translations } from '../src/format';
import { type File, readFile } from '../src/model/file';

type Sample = Partial<Omit<RawLayer, 'data'>> & {
  id: string;
  says?: LayerData;
  data?: RawLayer['data'];
};

/** A layer as the plugin reads it, with only what the test needs to say. */
export function layer({ says = {}, data, ...rest }: Sample): RawLayer {
  const parts = Object.entries(says).map(([part, value]) => [part, encodePart(rest.id, value)]);
  return {
    name: rest.id,
    kind: rest.words === undefined ? 'board' : 'text',
    picture: false,
    words: '',
    children: 0,
    path: [],
    screen: 'home',
    component: '',
    hidden: false,
    root: false,
    variants: [],
    set: '',
    link: null,
    origins: [],
    data: { ...Object.fromEntries(parts), ...data },
    ...rest,
  };
}

interface FileSample {
  layers?: RawLayer[];
  origins?: RawFile['origins'];
  languages?: string[];
  strings?: Record<string, Translations>;
  libraries?: RawFile['libraries'];
  unread?: number;
  /** The boards that nobody has said if they are a screen. The others are pages. */
  undecided?: string[];
}

const boards = [
  { id: 'home', name: 'Home', page: 'App', width: 360 },
  { id: 'pay', name: 'Payment', page: 'App', width: 360 },
];

function asScreen(one: RawLayer): RawLayer {
  const board = boards.find(({ id }) => id === one.id);
  if (!board || one.data.screen) return one;
  const screen = encodePart(one.id, { name: board.name, size: 'narrow', opens: 'page' });
  return { ...one, data: { ...one.data, screen } };
}

export function rawFile(sample: FileSample = {}): RawFile {
  const strings = Object.entries(sample.strings ?? {}).map(([key, words]) => [
    `string:${key}`,
    JSON.stringify(words),
  ]);
  return {
    id: 'file',
    name: 'Trips',
    data: {
      languages: JSON.stringify(sample.languages ?? ['en', 'es']),
      ...Object.fromEntries(strings),
    },
    layers: (sample.layers ?? []).map((one) =>
      sample.undecided?.includes(one.id) ? one : asScreen(one),
    ),
    origins: sample.origins ?? [],
    boards,
    libraries: sample.libraries ?? [],
    tokens: [],
    pages: ['page'],
    unread: sample.unread ?? 0,
  };
}

export const file = (sample: FileSample = {}): File => readFile(rawFile(sample));

/** The file after those writes, as Penpot would have it. */
export function after(before: File, writes: Write[]): File {
  const raw = structuredClone(before.raw);
  for (const { target, key, value } of writes) {
    const data = target === 'file' ? raw.data : raw.layers.find((l) => l.id === target)!.data;
    if (value === null) delete data[key];
    else data[key] = value;
  }
  return readFile(raw);
}
