import { describe, expect, it } from 'vitest';
import type { LayerData, Translations } from '../src/format';
import { pluralFormsOf } from '../src/model/plurals';
import { problemsOf } from '../src/model/problems';
import { after, file, layer } from './files';

const groups = (
  layers: ({ id: string; words?: string } & LayerData)[],
  strings: Record<string, Translations> = {},
) => {
  const all = layers.map(({ id, words, ...says }) => layer({ id, words, says }));
  return problemsOf(file({ layers: all, strings })).map((problem) => problem.group);
};
const fixed = (key: string) => ({ kind: 'fixed' as const, key });

describe('what is left to fix', () => {
  it('is nothing in a finished file', () => {
    const layers = [
      { id: 'a', words: 'Pay now', text: fixed('pay') },
      { id: 'b', click: { kind: 'screen' as const, id: 'pay', name: 'Payment' } },
      { id: 'c', words: 'Jane Doe', text: { kind: 'data' as const, name: 'name' } },
    ];
    expect(groups(layers, { pay: { en: 'Pay now', es: 'Pagar ahora' } })).toEqual([]);
  });

  it.each([
    ['Texts to decide', { id: 'a', words: 'Pay now' }],
    ['Texts without a key', { id: 'a', words: 'Pay now', text: fixed('') }],
    ['Texts whose key is gone', { id: 'a', words: 'Pay now', text: fixed('gone') }],
    ['Clicks that do nothing', { id: 'a', click: { kind: 'undecided' as const } }],
    ['Clicks that do nothing', { id: 'a', click: { kind: 'action' as const, description: ' ' } }],
    [
      'Clicks to a screen that is gone',
      { id: 'a', click: { kind: 'screen' as const, id: 'x', name: 'Old' } },
    ],
  ])('%s', (group, sample) => {
    expect(groups([sample])).toEqual([group]);
  });

  it('is a translation that is missing, or that loses a piece', () => {
    expect(groups([], { a: { en: 'Pay' } })).toEqual(['Not translated']);
    expect(groups([], { a: { en: 'Hi {name}', es: 'Hola' } })).toEqual([
      'Translations that lose something',
    ]);
  });

  it('is one text with two keys, and the fix leaves one', () => {
    const strings = { a: { en: 'Pay', es: 'Pagar' }, b: { en: 'Pay', es: 'Paga' } };
    const read = file({ strings });
    const [problem] = problemsOf(read);
    expect(problem.fixes.map((fix) => fix.label)).toEqual(['Keep a', 'Keep b']);
    expect(after(read, problem.fixes[1].writes).strings).toEqual({ b: strings.b });
  });

  it('is a design whose words changed, and the fix takes them', () => {
    const says = { text: fixed('pay') };
    const read = file({
      layers: [layer({ id: 'a', words: 'Pay it', says })],
      strings: { pay: { en: 'Pay now', es: 'Pagar' } },
    });
    const [problem] = problemsOf(read);
    expect(problem.group).toBe('A key that says another thing');
    expect(after(read, problem.fixes[0].writes).strings.pay.en).toBe('Pay it');
  });

  it('counts the forms that each language has', () => {
    expect(pluralFormsOf('es')).toEqual(['one', 'other']);
    expect(pluralFormsOf('pl')).toEqual(['one', 'few', 'many', 'other']);
    expect(pluralFormsOf('ja')).toEqual(['other']);
  });
});
