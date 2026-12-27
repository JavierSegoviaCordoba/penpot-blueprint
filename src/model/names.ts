import { type File, seenOf } from './file';

export interface Named {
  name: string;
  times: number;
}

/** Each name once, in order, and how many times it is said. Capital letters do not make another. */
export function countNames(names: string[]): Named[] {
  const found = new Map<string, Named>();
  for (const name of names) {
    const key = name.toLowerCase();
    const known = found.get(key) ?? { name, times: 0 };
    found.set(key, { ...known, times: known.times + 1 });
  }
  return [...found.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/** The places out of the app, or the screens that are not drawn, that the clicks of the file say. */
export const namesInClicks = (file: File, kind: 'outside' | 'missing'): Named[] =>
  countNames(
    [...file.layers.values()].flatMap((layer) => {
      const { click } = seenOf(file, layer).data;
      return click?.kind === kind && click.name ? click.name : [];
    }),
  );

const usual = [
  'A link of an email',
  'A link of the web',
  'A notification',
  'Another app',
  'The start of the app',
];

/** What can open a screen from outside: the usual things, and the ones that the file says. */
export function openersOf(file: File): string[] {
  const said = [...file.layers.values()].flatMap((layer) => {
    const outside = seenOf(file, layer).data.screen?.outside;
    return typeof outside === 'string' ? outside : [];
  });
  return countNames([...usual, ...said]).map(({ name }) => name);
}
