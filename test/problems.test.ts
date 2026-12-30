import { describe, expect, it } from 'vitest';
import { encodePart, type LayerData, type Translations } from '../src/format';
import { readFile, seenOf } from '../src/model/file';
import { pluralFormsOf } from '../src/model/plurals';
import { autoFixesOf, problemsOf } from '../src/model/problems';
import { after, file, layer as anyLayer } from './files';

/** What happens with a long text is in the tests of its room: here all of them say it. */
const layer: typeof anyLayer = (sample) =>
  anyLayer({
    ...sample,
    ...(sample.words !== undefined && { says: { room: { tooLong: 'wrap' }, ...sample.says } }),
  });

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
    ['Clicks that do nothing', { id: 'a', click: { kind: 'outside' as const, name: '' } }],
    ['Screens that are not drawn yet', { id: 'a', click: { kind: 'missing' as const } }],
    [
      'Clicks to a screen that is gone',
      { id: 'a', click: { kind: 'screen' as const, id: 'x', name: 'Old' } },
    ],
    [
      'Clicks to a screen that is gone',
      {
        id: 'a',
        click: { kind: 'outside' as const, name: 'Help center', back: { id: 'x', name: 'Old' } },
      },
    ],
  ])('%s', (group, sample) => {
    expect(groups([sample])).toEqual([group]);
  });

  it('is not what a hidden piece of a copy leaves to its component', () => {
    const undecided = { kind: 'undecided' as const };
    const copy = { origins: ['main'], hidden: true };
    const asked = (more: object) =>
      problemsOf(
        file({
          layers: [
            layer({ id: 'words', words: 'Title', ...more }),
            layer({ id: 'button', says: { click: undecided }, ...more }),
          ],
        }),
      ).length;
    expect(asked(copy)).toBe(0);
    expect(asked({ ...copy, hidden: false })).toBe(2);
    // Nobody else says what a layer that is not a copy means
    expect(asked({ hidden: true })).toBe(2);
  });

  it('is not a click that the prototype decides, and what it says is proposed', () => {
    const undecided = { kind: 'undecided' as const, as: 'tab' as const };
    const component = 'Tab';
    const toPay = { to: 'board' as const, id: 'pay', name: 'Payment' };
    const url = 'https://example.com/terms';
    const read = file({
      layers: [
        layer({ id: 'goes', component, link: toPay, says: { click: undecided } }),
        layer({ id: 'back', component, link: { to: 'back' }, says: { click: undecided } }),
        layer({ id: 'gone', component, link: { ...toPay, id: 'x' }, says: { click: undecided } }),
        layer({ id: 'web', component, link: { to: 'web', url }, says: { click: undecided } }),
        layer({ id: 'half', link: toPay, says: { click: { kind: 'screen', id: '', name: '' } } }),
      ],
    });
    const problems = problemsOf(read);
    expect(problems.map(({ rule, layers }) => [rule, ...layers])).toEqual(
      ['gone', 'web', 'half'].map((id) => ['click-does-nothing', id]),
    );
    const proposals = problems.flatMap((problem) => problem.proposals ?? []);
    expect(proposals.map(({ label }) => label)).toEqual([`Open ${url}`, 'Go to Payment']);
    const next = after(
      read,
      proposals.flatMap(({ writes }) => writes),
    );
    const clickOf = (id: string) => seenOf(next, next.layers.get(id)!).data.click;
    expect(clickOf('web')).toEqual({ kind: 'link', url, as: 'tab' });
    expect(clickOf('half')).toEqual({ kind: 'screen', id: 'pay', name: 'Payment' });
    expect(problemsOf(next).map(({ layers }) => layers)).toEqual([['gone']]);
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
    expect(problem.proposals?.map((fix) => fix.label)).toEqual(['Keep a', 'Keep b']);
    expect(after(read, problem.proposals![1].writes).strings).toEqual({ b: strings.b });
  });

  it('is a design whose words changed, and the fix takes them', () => {
    const says = { text: fixed('pay') };
    const read = file({
      layers: [layer({ id: 'a', words: 'Pay it', says })],
      strings: { pay: { en: 'Pay now', es: 'Pagar' } },
    });
    const [problem] = problemsOf(read);
    expect(problem.group).toBe('A key that says another thing');
    expect(after(read, problem.proposals![0].writes).strings.pay.en).toBe('Pay it');
  });

  it('is a screen with another name, and its clicks take it, also inside a component', () => {
    const click = { kind: 'screen' as const, id: 'pay', name: 'Old' };
    const read = file({
      layers: [
        layer({ id: 'main', screen: null, component: 'Button', says: { click } }),
        layer({ id: 'copy', origins: ['main'], data: { click: encodePart('main', click) } }),
        layer({ id: 'b', says: { click } }),
      ],
    });
    const problems = problemsOf(read);
    expect(problems.map((problem) => problem.layers)).toEqual([['main'], ['b']]);
    const next = after(read, autoFixesOf(problems));
    expect(seenOf(next, next.layers.get('copy')!).data.click).toEqual({
      ...click,
      name: 'Payment',
    });
    expect(problemsOf(next)).toEqual([]);
  });

  it('is a lost key, made again alone only if there is no doubt of what it said', () => {
    const says = { text: fixed('pay') };
    const read = file({
      languages: ['en'],
      layers: ['a', 'b'].map((id) => layer({ id, words: 'Pay now', says })),
    });
    const writes = autoFixesOf(problemsOf(read));
    expect(writes).toHaveLength(1);
    expect(problemsOf(after(read, writes))).toEqual([]);
    const doubt = file({
      layers: ['a', 'b'].map((id) => layer({ id, words: `Pay ${id}`, says })),
    });
    expect(problemsOf(doubt)).toHaveLength(2);
    expect(autoFixesOf(problemsOf(doubt))).toEqual([]);
  });

  it('knows the screens of other files by the list, and a checkbox needs no destination', () => {
    const click = { kind: 'screen' as const, id: 'far', name: 'Old', file: 'other' };
    const read = file({
      layers: [
        layer({ id: 'a', says: { click } }),
        layer({
          id: 'b',
          component: 'Checkbox',
          says: { click: { kind: 'undecided' as const, as: 'checkbox' as const } },
        }),
      ],
    });
    expect(problemsOf(read).map((problem) => problem.rule)).toEqual(['click-to-nowhere']);
    const entry = { name: 'Payments', file: 'other', fileName: 'Money', page: 'App' };
    read.raw.data['screen:far'] = JSON.stringify(entry);
    const listed = readFile(read.raw);
    expect(problemsOf(listed).map((problem) => problem.autoFix?.label)).toEqual(['Use Payments']);
  });

  it('is a click that comes back to a screen with another name', () => {
    const click = {
      kind: 'outside' as const,
      name: 'Help center',
      back: { id: 'pay', name: 'Old' },
    };
    const read = file({ layers: [layer({ id: 'a', says: { click } })] });
    const next = after(read, autoFixesOf(problemsOf(read)));
    expect(seenOf(next, next.layers.get('a')!).data.click).toEqual({
      ...click,
      back: { id: 'pay', name: 'Payment' },
    });
  });

  it('is a screen that was not drawn, until the click goes to its board', () => {
    const click = { kind: 'missing' as const, name: 'Payment', as: 'tab' as const };
    const read = file({
      layers: [
        layer({ id: 'a', component: 'Tab', says: { click } }),
        layer({ id: 'pay', name: 'Payment' }),
      ],
    });
    const [problem] = problemsOf(read);
    expect(problem.proposals?.map((fix) => fix.label)).toEqual(['Go to Payment']);
    const next = after(read, problem.proposals![0].writes);
    expect(seenOf(next, next.layers.get('a')!).data.click).toEqual({
      kind: 'screen',
      id: 'pay',
      name: 'Payment',
      as: 'tab',
    });
    expect(problemsOf(next)).toEqual([]);
  });

  it('counts the forms that each language has', () => {
    expect(pluralFormsOf('es')).toEqual(['one', 'other']);
    expect(pluralFormsOf('pl')).toEqual(['one', 'few', 'many', 'other']);
    expect(pluralFormsOf('ja')).toEqual(['other']);
  });
});
