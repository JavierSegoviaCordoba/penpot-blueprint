import { describe, expect, it } from 'vitest';
import type { TextData, Translations } from '../src/format';
import { languagesOf, sayIn } from '../src/model/saying';
import { file, layer } from './files';

const says = (words: string, text: TextData | undefined, strings: Record<string, Translations>) =>
  sayIn(file({ layers: [layer({ id: 'a', words, says: text && { text } })], strings }), 'es');
const pay: TextData = { kind: 'fixed', key: 'pay' };

describe('what a text says in another language', () => {
  it('is its translation, with the look of its first words', () => {
    const strings = { pay: { en: 'Pay now', es: 'Pagar ahora' } };
    expect(says('Pay now', pay, strings)).toEqual([
      { id: 'a', runs: [{ text: 'Pagar ahora', like: 0 }] },
    ]);
  });

  it('has the data of the design, and the look of each word, in the order of that language', () => {
    const text: TextData = {
      kind: 'fixed',
      key: 'terms',
      pieces: [
        { name: 'name', words: 'Jane', data: true },
        { name: 'terms', words: 'terms of use' },
      ],
    };
    const strings = {
      terms: {
        en: '{name}, read the <terms>terms of use</terms>',
        es: 'Lee las <terms>condiciones</terms>, {name}',
      },
    };
    expect(says('Jane, read the terms of use', text, strings)).toEqual([
      {
        id: 'a',
        runs: [
          { text: 'Lee las ', like: 4 },
          { text: 'condiciones', like: 15 },
          { text: ', ', like: 4 },
          { text: 'Jane', like: 0 },
        ],
      },
    ]);
  });

  it.each([
    ['1', '1 plaza'],
    ['3', '3 plazas'],
    ['many', 'many plazas'],
  ])('has the form of the number of the design: %s', (count, said) => {
    const text: TextData = {
      kind: 'fixed',
      key: 'seats',
      pieces: [{ name: 'n', words: count, data: true, number: true }],
    };
    const strings = {
      seats: {
        en: { one: '{n} seat', other: '{n} seats' },
        es: { one: '{n} plaza', other: '{n} plazas' },
      },
    };
    const [saying] = says(`${count} ${count === '1' ? 'seat' : 'seats'}`, text, strings);
    expect('runs' in saying && saying.runs.map((run) => run.text).join('')).toBe(said);
  });

  it('has the form of the piece that is said to be the number, and of no other one', () => {
    const [table, count] = [
      { name: 'table', words: '1', data: true as const },
      { name: 'count', words: '3', data: true as const },
    ];
    const strings = {
      seats: {
        en: { one: 'Table {table}: {count} seat', other: 'Table {table}: {count} seats' },
        es: { one: 'Mesa {table}: {count} plaza', other: 'Mesa {table}: {count} plazas' },
      },
    };
    const said = (pieces: (typeof table | (typeof table & { number: true }))[]) => {
      const text: TextData = { kind: 'fixed', key: 'seats', pieces };
      const [saying] = says('Table 1: 3 seats', text, strings);
      return 'runs' in saying && saying.runs.map((run) => run.text).join('');
    };
    expect(said([table, { ...count, number: true }])).toBe('Mesa 1: 3 plazas');
    expect(said([{ ...table, number: true }, count])).toBe('Mesa 1: 3 plaza');
    // Nobody says which one it is, and it is not guessed.
    expect(said([table, count])).toBe('Mesa 1: 3 plazas');
  });

  it('is of a string of a library too, and its languages can be chosen', () => {
    const all = { 'string:pay': '{"en":"Pay now","es":"Pagar","fr":"Payer"}' };
    const read = file({
      layers: [layer({ id: 'a', words: 'Pay now', says: { text: pay } })],
      languages: ['en'],
      libraries: [{ id: 'l', name: 'Library', data: all }],
    });
    expect(sayIn(read, 'fr')).toEqual([{ id: 'a', runs: [{ text: 'Payer', like: 0 }] }]);
    expect(languagesOf(read)).toEqual(['en', 'es', 'fr']);
  });
});

describe('a text that stays as the design has it', () => {
  it('is nobody’s business when the app puts it', () => {
    expect(says('120', { kind: 'data', name: 'price' }, {})).toEqual([]);
  });

  it.each([
    ['undecided', undefined, {}],
    ['without-key', { kind: 'fixed', key: '' }, {}],
    ['key-is-gone', pay, {}],
    ['not-translated', pay, { pay: { en: 'Pay now', es: '' } }],
    ['changed', pay, { pay: { en: 'Pay', es: 'Pagar' } }],
    ['unknown-piece', pay, { pay: { en: 'Pay now', es: 'Pagar {price}' } }],
  ] as [string, TextData | undefined, Record<string, Translations>][])(
    'says why: %s',
    (left, text, strings) => {
      expect(says('Pay now', text, strings)).toEqual([expect.objectContaining({ id: 'a', left })]);
    },
  );
});
