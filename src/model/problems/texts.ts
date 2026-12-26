import { sourceOf, translationsOf } from '../file';
import { keysThatSay } from '../keys';
import { lostPieces, templateOf } from '../pieces';
import { isPlural } from '../plurals';
import { chooseKey, setWords } from '../writes';
import { dataOf, eachLayer, whereIs } from './problem';

export const undecidedTexts = eachLayer('Texts to decide', (file, layer) => {
  if (layer.kind !== 'text' || !layer.words.trim() || dataOf(file, layer).text) return;
  return { detail: `${whereIs(file, layer)}: is it fixed or data?` };
});

export const textsWithoutKey = eachLayer('Texts without a key', (file, layer) => {
  const { text } = dataOf(file, layer);
  if (layer.kind !== 'text' || text?.kind !== 'fixed' || text.key) return;
  const template = templateOf(layer.words, text.pieces);
  return {
    fixes: keysThatSay(file, template)
      .slice(0, 2)
      .map((key) => ({
        label: `Use ${key}`,
        writes: chooseKey(file, layer, { ...text, key }, template),
      })),
  };
});

export const lostStrings = eachLayer('Texts whose key is gone', (file, layer) => {
  const { text } = dataOf(file, layer);
  if (text?.kind !== 'fixed' || !text.key || translationsOf(file, text.key)) return;
  const template = templateOf(layer.words, text.pieces);
  return {
    detail: `${whereIs(file, layer)}: ${text.key}`,
    fixes: [{ label: 'Make it again', writes: setWords(file, text.key, sourceOf(file), template) }],
  };
});

/** The words of the design changed after its string was written, or two texts share a key. */
export const textsThatSayAnother = eachLayer('A key that says another thing', (file, layer) => {
  const { text } = dataOf(file, layer);
  if (layer.kind !== 'text' || text?.kind !== 'fixed' || !text.key) return;
  const says = translationsOf(file, text.key)?.[sourceOf(file)];
  if (says === undefined || says === '') return;
  const template = templateOf(layer.words, text.pieces);
  const forms = isPlural(says) ? Object.values(says) : [says];
  if (forms.includes(template)) return;
  const { [text.key]: here } = file.strings;
  return {
    detail: `${whereIs(file, layer)}: ${text.key} says “${isPlural(says) ? says.other : says}”`,
    fixes:
      here && !isPlural(says)
        ? [
            {
              label: 'Use the words of the design',
              writes: setWords(file, text.key, sourceOf(file), template),
            },
          ]
        : [],
  };
});

export const textsWithLostPieces = eachLayer('Pieces that are not in the text', (file, layer) => {
  const { text } = dataOf(file, layer);
  if (layer.kind !== 'text' || text?.kind !== 'fixed') return;
  const lost = lostPieces(layer.words, text.pieces);
  if (!lost.length) return;
  return { detail: `${whereIs(file, layer)}: ${lost.map((p) => `“${p.words}”`).join(', ')}` };
});
