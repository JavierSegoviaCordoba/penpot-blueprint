import type { Piece } from '../format';
import { type Segment, segmentsOf } from './pieces';

export interface Range {
  start: number;
  end: number;
}
export interface Word extends Range {
  text: string;
  /** Spaces and marks, which are not chosen by themselves. */
  blank: boolean;
}

/** The words of a part of a text, with the spaces and the marks between them. */
export function wordsOf({ text, start }: Segment): Word[] {
  let at = start;
  return text
    .split(/([\s,.:;!?¡¿()“”"]+)/)
    .filter(Boolean)
    .map((part) => {
      const word = { text: part, start: at, end: at + part.length };
      at = word.end;
      return { ...word, blank: /^[\s,.:;!?¡¿()“”"]+$/.test(part) };
    });
}

/** From one word to another one, unless there is a piece between them. */
export function rangeOver(from: Range, to: Range, segments: Segment[]): Range {
  const range = { start: Math.min(from.start, to.start), end: Math.max(from.end, to.end) };
  const crossed = segments.some((s) => s.piece && s.start < range.end && s.end > range.start);
  return crossed ? to : range;
}

/** The pieces with a new one in its place: they are always in the order of the text. */
export function insertPiece(words: string, pieces: Piece[], piece: Piece, at: Range): Piece[] {
  const before = segmentsOf(words, pieces).filter((s) => s.piece && s.end <= at.start);
  return [...pieces.slice(0, before.length), piece, ...pieces.slice(before.length)];
}

/** A name for a piece that has none: `3` is `count`, and `terms of use` is `terms_of_use`. */
export function pieceName(words: string, taken: string[]): string {
  const slug = words
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^[\d_]+|_+$/g, '');
  const name = /\d/.test(words) ? 'count' : slug || 'text';
  let free = name;
  for (let n = 2; taken.includes(free); n++) free = `${name}_${n}`;
  return free;
}
