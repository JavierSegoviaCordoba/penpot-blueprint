import { boardOf, type File, type Layer, seenOf, sourceOf, translationsOf } from './file';
import { mainForm } from './plurals';

/** `Trip detail` is `trip_detail`. */
export const slug = (words: string) =>
  words
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/<\/?\w+>|\{\w+\}/g, ' ')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

/** The code of the app has a name for each key, as `payment.pay_now`. */
export const isKey = (key: string) => /^[a-z0-9]+([._-][a-z0-9]+)*$/.test(key);

/** The closest one that the code can use. */
export const keyFrom = (words: string) => words.split('.').map(slug).filter(Boolean).join('.');

/**
 * A key for a text: where it is, and the start of what it says. `mine` is the one that it has now, when
 * no other text has it.
 */
export function suggestKey(file: File, layer: Layer, template: string, mine?: string): string {
  const board = layer.screen ? file.layers.get(layer.screen) : undefined;
  const screen = board && seenOf(file, board).data.screen?.name;
  const area = slug(screen || boardOf(file, layer)?.name || layer.component) || 'common';
  const start = slug(template).split('_').slice(0, 4).join('_') || 'text';
  const key = `${area}.${start}`;
  for (let n = 1; ; n++) {
    const free = n === 1 ? key : `${key}_${n}`;
    const taken = translationsOf(file, free);
    if (!taken || free === mine || mainForm(taken[sourceOf(file)]) === template) return free;
  }
}

/** The strings that already say the same. */
export function keysThatSay(file: File, template: string): string[] {
  const all = [file.strings, ...file.libraries.map((library) => library.all)];
  const keys = all.flatMap((strings) =>
    Object.keys(strings).filter((key) => mainForm(strings[key][sourceOf(file)]) === template),
  );
  return [...new Set(keys)].filter(() => template !== '');
}
