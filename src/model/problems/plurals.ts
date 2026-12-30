import type { FixedText } from '../../format';
import { type File, type Layer, seenOf, translationsOf } from '../file';
import { isPlural } from '../plurals';
import { setPart } from '../writes';
import { aboutLayer, type Fix, type Found, type Rule, whereIs } from './problem';

interface Said {
  layer: Layer;
  text: FixedText;
}

/** Nobody says which number chooses between the forms of the string. */
export const pluralsWithoutNumber: Rule = {
  id: 'plural-without-number',
  group: 'Texts that change with a number that nobody says',
  find: (file) =>
    [...Map.groupBy(withoutNumber(file), ({ text }) => text.key).values()].map((all) =>
      about(file, all),
    ),
};

/** Where it is said, also inside a component: its copies have it from there. */
const withoutNumber = (file: File): Said[] =>
  [...file.layers.values()].flatMap((layer) => {
    const { data, own } = seenOf(file, layer);
    const { text } = data;
    if (layer.aside || layer.kind !== 'text' || !own.has('text')) return [];
    if (text?.kind !== 'fixed' || text.pieces?.some((piece) => piece.number)) return [];
    const words = Object.values(translationsOf(file, text.key) ?? {});
    return words.some(isPlural) ? { layer, text } : [];
  });

const dataOf = ({ text }: Said) => (text.pieces ?? []).filter((piece) => piece.data);

function about(file: File, all: Said[]): Found {
  const [{ layer, text }] = all;
  const found = {
    ...aboutLayer(file, layer),
    about: text.key,
    detail: `${whereIs(file, layer)}: ${text.key}`,
    layers: all.map((one) => one.layer.id),
  };
  const names = [...new Set(all.flatMap(dataOf).map(({ name }) => name))];
  const fixes = names.map((name) => numberIs(all, name));
  const isSure = all.every((one) => {
    const data = dataOf(one);
    return data.length === 1 && /^\d+$/.test(data[0].words);
  });
  return names.length === 1 && isSure
    ? { ...found, autoFix: fixes[0] }
    : { ...found, proposals: fixes };
}

/** The piece with that name is the number, in all the layers that have it. */
const numberIs = (all: Said[], name: string): Fix => ({
  label: `The number is ${name}`,
  writes: all.flatMap(({ layer, text }) => {
    const isIt = (piece: { name: string; data?: true }) => piece.data && piece.name === name;
    if (!text.pieces?.some(isIt)) return [];
    const pieces = text.pieces.map((piece) =>
      isIt(piece) ? { ...piece, number: true as const } : piece,
    );
    return setPart(layer, 'text', { ...text, pieces });
  }),
});
