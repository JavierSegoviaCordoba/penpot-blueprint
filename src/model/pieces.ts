import type { Piece, Words } from '../format';

export interface Segment {
  text: string;
  start: number;
  end: number;
  piece?: Piece;
}

export interface Placed {
  piece: Piece;
  /** Where its words start, or nothing if the text does not say them. */
  start: number | undefined;
}

/** Every place where the text says some words, from one on. */
function startsOf(said: string, words: string, from: number): number[] {
  const starts: number[] = [];
  for (let at = words.indexOf(said, from); at >= 0; at = words.indexOf(said, at + 1)) {
    starts.push(at);
  }
  return starts;
}

/** Where each piece is. It is looked for after the one before it, and leaves as many as it `skips`. */
export function placesOf(words: string, pieces: Piece[] = []): Placed[] {
  let at = 0;
  return pieces.map((piece) => {
    const start: number | undefined = startsOf(piece.words, words, at)[piece.skips ?? 0];
    if (start !== undefined) at = start + piece.words.length;
    return { piece, start };
  });
}

/** The pieces, that say with `skips` that they are where they are. */
export function piecesAt(words: string, placed: Placed[]): Piece[] {
  let at = 0;
  return placed.map(({ piece, start }) => {
    if (start === undefined) return piece;
    const { skips: _, ...rest } = piece;
    const skips = startsOf(piece.words, words, at).indexOf(start);
    at = start + piece.words.length;
    return skips ? { ...rest, skips } : rest;
  });
}

/** Cuts a text by its pieces. */
export function segmentsOf(words: string, pieces: Piece[] = []): Segment[] {
  const segments: Segment[] = [];
  let at = 0;
  for (const { piece, start } of placesOf(words, pieces)) {
    if (start === undefined) continue;
    if (start > at) segments.push({ text: words.slice(at, start), start: at, end: start });
    at = start + piece.words.length;
    segments.push({ text: piece.words, start, end: at, piece });
  }
  if (at < words.length) segments.push({ text: words.slice(at), start: at, end: words.length });
  return segments;
}

/** The pieces that the text does not say any more. */
export function lostPieces(words: string, pieces: Piece[] = []): Piece[] {
  return placesOf(words, pieces)
    .filter(({ start }) => start === undefined)
    .map(({ piece }) => piece);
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
