import { describe, expect, it } from 'vitest';
import { insertPiece, withoutPiece } from '../src/model/select';
import { lostPieces, piecesIn, segmentsOf, templateOf } from '../src/model/pieces';

const name = { name: 'name', words: 'Jane', data: true, color: 'color.primary' } as const;
const terms = { name: 'terms', words: 'terms of use', color: 'color.link' };

describe('the pieces of a text', () => {
  it('are data, or words with their own look', () => {
    expect(templateOf('Hi Jane, read the terms of use.', [name, terms])).toBe(
      'Hi {name}, read the <terms>terms of use</terms>.',
    );
  });

  it('are looked for one after the other, so the same words can be two pieces', () => {
    const pieces = [
      { name: 'done', words: '3', data: true as const },
      { name: 'total', words: '3', data: true as const },
    ];
    expect(templateOf('3 of 3 seats', pieces)).toBe('{done} of {total} seats');
  });

  it('say how many of the same words are before, so the second one can be alone', () => {
    const words = '3 of 3 seats';
    const total = { name: 'total', words: '3', data: true as const };
    const alone = insertPiece(words, [], total, { start: 5, end: 6 });
    expect(alone).toEqual([{ ...total, skips: 1 }]);
    expect(templateOf(words, alone)).toBe('3 of {total} seats');
    const done = { name: 'done', words: '3', data: true as const };
    const both = insertPiece(words, alone, done, { start: 0, end: 1 });
    expect(both).toEqual([done, total]);
    expect(templateOf(words, both)).toBe('{done} of {total} seats');
    expect(withoutPiece(words, both, both[0])).toEqual(alone);
    expect(lostPieces('3 seats', alone)).toEqual(alone);
  });

  it('know where they are, to be painted', () => {
    const [, piece] = segmentsOf('Hi Jane', [name]);
    expect([piece.start, piece.end]).toEqual([3, 7]);
  });

  it('are lost when the design does not say them any more', () => {
    expect(lostPieces('Hi John', [name])).toEqual([name]);
    expect(templateOf('Hi John', [name])).toBe('Hi John');
  });

  it('are found in a translation', () => {
    expect([...piecesIn('Lee los <terms>términos</terms>, {name}')]).toEqual(['terms', 'name']);
  });
});
