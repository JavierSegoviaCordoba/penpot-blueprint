import { describe, expect, it } from 'vitest';
import type { Piece } from '../src/format';
import { seenOf } from '../src/model/file';
import { autoFixesOf, problemsOf } from '../src/model/problems';
import { after, file, layer } from './files';

const seats = {
  en: { one: '{count} seat', other: '{count} seats' },
  es: { one: '{count} plaza', other: '{count} plazas' },
};
const count: Piece = { name: 'count', words: '3', data: true };
const said = (id: string, words: string, pieces: Piece[], more: object = {}) =>
  layer({
    id,
    words,
    says: { room: { tooLong: 'wrap' }, text: { kind: 'fixed', key: 'seats', pieces } },
    ...more,
  });
const read = (...layers: ReturnType<typeof layer>[]) => file({ layers, strings: { seats } });
const plurals = (one: ReturnType<typeof read>) =>
  problemsOf(one).filter(({ rule }) => rule === 'plural-without-number');
const numbersIn = (one: ReturnType<typeof read>, id: string) => {
  const { text } = seenOf(one, one.layers.get(id)!).data;
  return text?.kind === 'fixed' && text.pieces?.filter((piece) => piece.number).map((p) => p.name);
};

describe('a text that changes with a number', () => {
  it('is right when a piece says that it is it', () => {
    expect(plurals(read(said('a', '3 seats', [{ ...count, number: true }])))).toEqual([]);
  });

  it('is fixed alone with one piece of digits, in all the layers of the string', () => {
    const before = read(
      said('a', '3 seats', [count], { screen: null, component: 'Seats' }),
      said('b', '5 seats', [{ ...count, words: '5' }]),
      layer({ id: 'copy', words: '3 seats', origins: ['a'] }),
    );
    const problems = plurals(before);
    expect(problems.map(({ layers }) => layers)).toEqual([['a', 'b']]);
    const next = after(before, autoFixesOf(problems));
    expect(['a', 'b', 'copy'].map((id) => numbersIn(next, id))).toEqual(Array(3).fill(['count']));
    expect(plurals(next)).toEqual([]);
  });

  it('is of a person with several pieces, or with one that has no digits', () => {
    const table: Piece = { name: 'table', words: '1', data: true };
    const look: Piece = { name: 'look', words: 'seats', color: 'color.primary' };
    const labels = (words: string, ...pieces: Piece[]) => {
      const [problem] = plurals(read(said('a', words, pieces)));
      expect(problem.autoFix).toBeUndefined();
      return problem.proposals?.map(({ label }) => label);
    };
    expect(labels('Table 1: 3 seats', table, count, look)).toEqual([
      'The number is table',
      'The number is count',
    ]);
    expect(labels('Many seats', { ...count, words: 'Many' })).toEqual(['The number is count']);
    expect(labels('Some seats')).toEqual([]);
  });
});
