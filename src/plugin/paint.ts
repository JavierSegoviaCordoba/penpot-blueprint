import type { Text, TextRange, Token } from '@penpot/plugin-types';
import type { Paint } from '../bridge/messages';
import { findShape } from './shapes';

type TypographyToken = Extract<Token, { type: 'typography' }>;

/**
 * Paints the words that have their own tokens. Penpot applies a token to a whole text and not to some
 * words of it, so the words get its value now, and get it again when the theme changes.
 */
export function paint(texts: Paint[]): void {
  const pending = texts.flatMap(({ layer, words, ranges }) => {
    const text = findShape(layer) as Text | null;
    // Somebody is writing in it: the ranges are of other words.
    if (!text || text.characters !== words) return [];
    return ranges.map((range) => ({ text, range }));
  });
  if (!pending.length) return;
  const tokens = activeTokens();
  const block = penpot.history.undoBlockBegin();
  try {
    for (const { text, range } of pending) {
      const words = text.getRange(range.start, range.end);
      paintColor(words, tokens.get(range.color ?? ''));
      paintTypography(words, tokens.get(range.typography ?? ''));
      paintWeight(words, tokens.get(range.weight ?? ''));
    }
  } finally {
    penpot.history.undoBlockFinish(block);
  }
}

function activeTokens(): Map<string, Token> {
  const sets = penpot.library.local.tokens.sets.filter((set) => set.active);
  return new Map(sets.flatMap((set) => set.tokens).map((token) => [token.name, token]));
}

function paintColor(words: TextRange, token: Token | undefined) {
  if (token?.type !== 'color') return;
  const color = toHex(token.resolvedValueString ?? '');
  if (!color) return;
  const [now, more] = Array.isArray(words.fills) ? words.fills : [];
  const same = !more && now?.fillColor?.toLowerCase() === color.fillColor;
  if (same && (now.fillOpacity ?? 1) === color.fillOpacity) return;
  words.fills = [color];
}

/** `#1f7a5c` and `#1f7a5c80` as Penpot wants them. Another way of saying a color is left as it is. */
function toHex(value: string) {
  const [, hex, alpha] = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(value) ?? [];
  if (!hex) return;
  const fillOpacity = alpha ? Math.round((parseInt(alpha, 16) / 255) * 100) / 100 : 1;
  return { fillColor: `#${hex.toLowerCase()}`, fillOpacity };
}

function paintWeight(words: TextRange, token: Token | undefined) {
  if (token?.type !== 'fontWeights') return;
  setIfOther(words, 'fontWeight', token.resolvedValueString);
}

function paintTypography(words: TextRange, token: Token | undefined) {
  if (token?.type !== 'typography') return;
  const [style] = (token as TypographyToken).resolvedValue ?? [];
  if (!style) return;
  setIfOther(words, 'fontSize', style.fontSizes);
  setIfOther(words, 'fontWeight', style.fontWeights);
  setIfOther(words, 'letterSpacing', style.letterSpacing);
}

type Property = 'fontSize' | 'fontWeight' | 'letterSpacing';

/** Writing what is already there would leave a change in the file each time that the plugin opens. */
function setIfOther(words: TextRange, property: Property, value: unknown) {
  if (value === undefined || value === null) return;
  if (words[property] !== `${value}`) words[property] = `${value}`;
}
