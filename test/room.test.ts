import type { Text } from '@penpot/plugin-types';
import { describe, expect, it } from 'vitest';
import type { RawBox, RawLayer } from '../src/bridge/messages';
import type { LayerData, Room } from '../src/format';
import { autoFixesOf, problemsOf } from '../src/model/problems';
import { boxOf } from '../src/plugin/box';
import { file, layer } from './files';

const main = (more: Partial<RawLayer> & { id: string; says?: LayerData }) =>
  layer({ screen: null, component: 'Card', ...more });
const box = (grows: RawBox['grows'], lines: number | null = 1) => ({ grows, lines });
const found = (layers: RawLayer[], rule: string) =>
  problemsOf(file({ layers })).filter((problem) => problem.rule === rule);
const missing = (...layers: RawLayer[]) => found(layers, 'text-without-room');
const cut = (...layers: RawLayer[]) => found(layers, 'amount-with-ellipsis');
const fixes = (...layers: RawLayer[]) =>
  Object.fromEntries(
    autoFixesOf(missing(...layers)).map(({ target, value }) => [target, JSON.parse(value!).value]),
  );
const proposed = (...layers: RawLayer[]) =>
  missing(...layers)
    .flatMap(({ proposals = [] }) => proposals)
    .map(({ writes: [{ value }] }) => JSON.parse(value!).value);
const ellipsis: Room = { lines: 1, tooLong: 'ellipsis' };

describe('a text that does not say what happens if it is too long', () => {
  it.each<[string, RawBox, Room]>([
    ['as wide as its words', box('width'), ellipsis],
    ['as wide as its words, with a break of line', box('width', 2), { tooLong: 'wrap' }],
    ['as high as its words', box('height', 3), { tooLong: 'wrap' }],
    ['of a fixed size', box('no', 2), { lines: 2, tooLong: 'ellipsis' }],
  ])('says what its box does: %s', (_, its, room) => {
    expect(fixes(main({ id: 'title', words: 'Lisbon', box: its }))).toEqual({ title: room });
  });

  it('is asked to a person if its box does not say its lines', () => {
    const [one] = missing(main({ id: 'title', words: 'Lisbon', box: box('no', null) }));
    expect(one.autoFix).toBeUndefined();
  });

  it('is mended in the component, and not in its copies', () => {
    const title = main({ id: 'title', words: 'Lisbon', box: box('width') });
    const copy = layer({ id: 'copy', words: 'Oporto', origins: ['title'], box: box('width') });
    expect(Object.keys(fixes(title, copy))).toEqual(['title']);
  });

  it('gets smaller if it is an amount, also only in a copy', () => {
    const value = main({ id: 'value', name: 'value', words: 'Value', box: box('width') });
    const large = main({ id: 'large', name: 'value', words: 'Value', box: box('height') });
    const copy = layer({ id: 'copy', words: '1,234.50 €', origins: ['value'], box: box('width') });
    const shrink = { lines: 1, tooLong: 'shrink' };
    expect(fixes(value, large, copy)).toEqual({ large: { tooLong: 'wrap' } });
    expect(proposed(value, copy)).toEqual([shrink]);
  });

  it('takes more lines if it is an amount out of a component, which cannot get smaller', () => {
    const total = layer({ id: 'total', words: '$1,234.50', box: box('width') });
    expect(fixes(total)).toEqual({});
    expect(proposed(total)).toEqual([{ tooLong: 'wrap' }]);
  });

  it('is not one that says it, nor what is written in a field, nor what is drawn by hand', () => {
    const says = { field: { type: 'text' as const } };
    expect(
      missing(
        main({ id: 'said', words: 'Lisbon', says: { room: ellipsis } }),
        main({ id: 'field', component: 'Field', root: true, says }),
        main({ id: 'value', component: 'Field', words: 'Jane Doe' }),
        main({ id: 'map', component: 'Map', root: true, says: { custom: { name: 'map' } } }),
        main({ id: 'city', component: 'Map', words: 'Lisbon' }),
      ),
    ).toEqual([]);
    expect(
      missing(
        main({ id: 'field', component: 'Field', root: true, says }),
        main({ id: 'placeholder', component: 'Field', words: 'Name' }),
      ),
    ).toHaveLength(1);
  });
});

describe('an amount with an ellipsis', () => {
  const says = { room: ellipsis };

  it('loses a number', () => {
    const [one] = cut(main({ id: 'price', words: '1.290 €', says }));
    expect(one.autoFix).toBeUndefined();
    expect(JSON.parse(one.proposals![0].writes[0].value!).value.tooLong).toBe('shrink');
  });

  it.each(['1.234 €', '1.234 EUR', 'USD 1,234.50'])('has a currency: %s', (words) => {
    expect(cut(main({ id: 'price', words, says }))).toHaveLength(1);
  });

  it('is said once for all the copies of a component', () => {
    const value = main({ id: 'value', words: 'Value', says });
    const copies = ['a', 'b'].map((id) => layer({ id, words: '$12.50', origins: ['value'] }));
    const all = cut(value, ...copies);
    expect(all).toHaveLength(1);
    expect(all[0].layers).toEqual(['a', 'b']);
  });

  it('is not a phrase with an amount, another number, nor one that gets smaller', () => {
    expect(
      cut(
        main({ id: 'phrase', words: 'Pay 1,234.50 €', says }),
        main({ id: 'change', words: '1 € ≈ 7.8 ¥', says }),
        main({ id: 'seats', words: '18 / 30', says }),
        main({ id: 'model', words: '3 PRO', says }),
        main({ id: 'rate', words: '1 EUR = 1.1 USD', says }),
        main({ id: 'two', words: '20 €', says: { room: { lines: 2, tooLong: 'ellipsis' } } }),
        main({ id: 'price', words: '20 €', says: { room: { lines: 1, tooLong: 'shrink' } } }),
      ),
    ).toEqual([]);
  });
});

describe('the lines of a text', () => {
  const text = (more: object) =>
    ({ growType: 'fixed', height: 40, fontSize: '16', lineHeight: '1.25', ...more }) as Text;

  it.each([
    [text({}), box('no', 2)],
    [text({ growType: 'auto-width', height: 19, lineHeight: '' }), box('width')],
    [text({ growType: 'auto-height', height: 4 }), box('height')],
    [text({ fontSize: 'mixed' }), box('no', null)],
  ])('are the ones that fit in its height', (from, expected) => {
    expect(boxOf(from)).toEqual(expected);
  });
});
