import { type File, isBroken, sourceOf, translationsOf, usesOf } from '../file';
import { keysThatSay } from '../keys';
import { lostPieces, templateOf } from '../pieces';
import { isPlural } from '../plurals';
import { chooseKey, setWords } from '../writes';
import { dataOf, eachLayer, isAsked } from './problem';

export const undecidedTexts = eachLayer('text-to-decide', 'Texts to decide', (file, layer) => {
  if (layer.kind !== 'text' || !layer.words.trim() || !isAsked(layer)) return;
  const { text } = dataOf(file, layer);
  if (text?.kind === 'data' && !text.name.trim())
    return { detail: 'what is the name of its data?' };
  if (text) return;
  if (layer.lost) {
    return { detail: 'which one of its component is it? Give it the same name, or say what it is' };
  }
  return { detail: 'is it fixed or data?' };
});

export const textsWithoutKey = eachLayer(
  'text-without-key',
  'Texts without a key',
  (file, layer) => {
    const { text } = dataOf(file, layer);
    if (layer.kind !== 'text' || text?.kind !== 'fixed' || text.key) return;
    if (!isAsked(layer)) return;
    const template = templateOf(layer.words, text.pieces);
    return {
      proposals: keysThatSay(file, template)
        .slice(0, 2)
        .map((key) => ({
          label: `Use ${key}`,
          writes: chooseKey(file, layer, { ...text, key }, template),
        })),
    };
  },
);

/** All the texts with that key have the same words, so there is no doubt of what it says. */
const sayTheSame = (file: File, key: string) =>
  new Set(
    usesOf(file, key).map((layer) => {
      const { text } = dataOf(file, layer);
      return templateOf(layer.words, text?.kind === 'fixed' ? text.pieces : []);
    }),
  ).size === 1;

export const lostStrings = eachLayer('key-is-gone', 'Texts whose key is gone', (file, layer) => {
  const { text } = dataOf(file, layer);
  if (text?.kind !== 'fixed' || !text.key || translationsOf(file, text.key)) return;
  // It is there, and what is wrong with it is told: another one would hide its translations.
  if (isBroken(file, text.key)) return;
  const template = templateOf(layer.words, text.pieces);
  return {
    detail: text.key,
    ...(sayTheSame(file, text.key) && {
      autoFix: {
        label: 'Make it again',
        writes: setWords(file, text.key, sourceOf(file), template),
      },
    }),
  };
});

/** The words of the design changed after its string was written, or two texts share a key. */
export const textsThatSayAnother = eachLayer(
  'key-says-another-thing',
  'A key that says another thing',
  (file, layer) => {
    const { text } = dataOf(file, layer);
    if (layer.kind !== 'text' || text?.kind !== 'fixed' || !text.key) return;
    const says = translationsOf(file, text.key)?.[sourceOf(file)];
    if (says === undefined || says === '') return;
    const template = templateOf(layer.words, text.pieces);
    const forms = isPlural(says) ? Object.values(says) : [says];
    if (forms.includes(template)) return;
    const { [text.key]: here } = file.strings;
    return {
      detail: `${text.key} says “${isPlural(says) ? says.other : says}”`,
      proposals:
        here && !isPlural(says)
          ? [
              {
                label: 'Use the words of the design',
                writes: setWords(file, text.key, sourceOf(file), template),
              },
            ]
          : [],
    };
  },
);

export const textsWithLostPieces = eachLayer(
  'lost-pieces',
  'Pieces that are not in the text',
  (file, layer) => {
    const { text } = dataOf(file, layer);
    if (layer.kind !== 'text' || text?.kind !== 'fixed') return;
    const lost = lostPieces(layer.words, text.pieces);
    if (!lost.length) return;
    return { detail: lost.map((p) => `“${p.words}”`).join(', ') };
  },
);
