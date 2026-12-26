import type { Piece, Words } from '../format';

export interface Segment {
  text: string;
  start: number;
  end: number;
  piece?: Piece;
}

/** Cuts a text by its pieces. Each one is looked for after the one before it. */
export function segmentsOf(words: string, pieces: Piece[] = []): Segment[] {
  const segments: Segment[] = [];
  let at = 0;
  for (const piece of pieces) {
    const start = words.indexOf(piece.words, at);
    if (start < 0) continue;
    if (start > at) segments.push({ text: words.slice(at, start), start: at, end: start });
    at = start + piece.words.length;
    segments.push({ text: piece.words, start, end: at, piece });
  }
  if (at < words.length) segments.push({ text: words.slice(at), start: at, end: words.length });
  return segments;
}

/** The pieces that the text does not say any more. */
export function lostPieces(words: string, pieces: Piece[] = []): Piece[] {
  const found = new Set(segmentsOf(words, pieces).map((segment) => segment.piece));
  return pieces.filter((piece) => !found.has(piece));
}

/**
 * The text as a string that can be translated: `{count}` is what the app puts, and
 * `<terms>terms of use</terms>` are words with their own look.
 */
export function templateOf(words: string, pieces: Piece[] = []): string {
  return segmentsOf(words, pieces)
    .map(({ text, piece }) => {
      if (!piece) return text;
      return piece.data ? `{${piece.name}}` : `<${piece.name}>${text}</${piece.name}>`;
    })
    .join('');
}

/** The names of the pieces that a string has. */
export function piecesIn(template: string): Set<string> {
  const names = new Set<string>();
  for (const [, data, words] of template.matchAll(/\{(\w+)\}|<(\w+)>.*?<\/\2>/gs)) {
    names.add(data ?? words);
  }
  return names;
}

export const formsOf = (words: Words | undefined): string[] => {
  if (words === undefined) return [];
  return typeof words === 'string' ? [words] : Object.values(words);
};
