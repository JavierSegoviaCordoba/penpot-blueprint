import { describe, expect, it } from 'vitest';
import type { RawLayer } from '../src/bridge/messages';
import type { LayerData, TextData } from '../src/format';
import { readFile, seenOf } from '../src/model/file';
import { problemsOf } from '../src/model/problems';
import { after, file, layer, rawFile } from './files';

const found = (rule: string, ...layers: RawLayer[]) =>
  problemsOf(file({ layers })).filter((problem) => problem.rule === rule);
const wrap = { tooLong: 'wrap' as const };

describe('a board that nobody has decided', () => {
  const read = file({
    layers: [
      layer({ id: 'home', name: 'Trips' }),
      layer({ id: 'note', words: 'Ask Jane Doe' }),
      layer({
        id: 'go',
        screen: 'pay',
        says: { click: { kind: 'screen', id: 'home', name: 'Home' } },
      }),
      layer({ id: 'pay', screen: 'pay' }),
    ],
    undecided: ['home'],
  });

  it('is asked, and nothing of what it has', () => {
    expect(read.boards.map(({ id }) => id)).toEqual(['pay']);
    const problems = problemsOf(read);
    expect(problems.map(({ rule, layers }) => [rule, ...layers])).toEqual([
      ['board-to-decide', 'home'],
    ]);
  });

  it('is a screen, or not, when a person says it', () => {
    const [isScreen, isNot] = problemsOf(read)[0].proposals!;
    const yes = after(read, isScreen.writes);
    expect(seenOf(yes, yes.layers.get('home')!).data.screen).toEqual({
      name: 'Trips',
      size: 'narrow',
      opens: 'page',
    });
    expect(problemsOf(yes).map(({ rule }) => rule)).toContain('text-to-decide');
    const no = after(read, isNot.writes);
    expect(problemsOf(no).map(({ rule }) => rule)).toEqual(['click-to-nowhere']);
  });
});

describe('data where nobody reads it', () => {
  it.each<[string, LayerData, Partial<RawLayer>]>([
    ['a text that a box says', { text: { kind: 'data', name: 'price' } }, {}],
    ['what only a component is', { native: ['apple'] }, {}],
    ['a list that is a component', { list: { name: 'trips' } }, { root: true, screen: null }],
    ['the screen of a layer', { screen: { name: 'Home', size: 'narrow', opens: 'page' } }, {}],
    ['a calendar inside a component', { calendar: { view: 'month' } }, { component: 'Card' }],
    ['a sideways screen', { scroll: 'horizontal' }, { id: 'home' }],
    ['the shadow of a copy', { effects: { glow: 'shadow' } }, { root: true, origins: ['x'] }],
  ])('is %s', (_, says, more) => {
    const one = layer({ id: 'a', ...more, says });
    const read = file({ layers: [one] });
    const [problem] = found('said-in-another-place', one);
    expect(problem.layers).toEqual([one.id]);
    const next = after(read, problem.proposals![0].writes);
    expect(problemsOf(next).filter(({ rule }) => rule === problem.rule)).toEqual([]);
  });

  it('is not what each one can say', () => {
    const effects = { glow: 'shadow' as const };
    expect(
      found(
        'said-in-another-place',
        layer({ id: 'home', says: { scroll: 'vertical' } }),
        layer({ id: 'main', root: true, screen: null, says: { effects, native: ['apple'] } }),
        layer({ id: 'row', says: { scroll: 'horizontal', list: { name: 'trips' } } }),
      ),
    ).toEqual([]);
  });
});

describe('what is said by halves', () => {
  it.each([
    [{ error: 'help' }, 'errorVariant'],
    [{ errorVariant: 'state = wrong' }, 'error'],
    [{ duration: 'motion.fast' }, 'focusedVariant'],
  ])('is a field with only %o', (half, about) => {
    const [problem, ...more] = found(
      'field-half-said',
      layer({ id: 'a', root: true, says: { field: { type: 'text', ...half } } }),
    );
    expect(more).toEqual([]);
    expect(problem.about).toBe(about);
  });

  it('is data without a name', () => {
    const says = { text: { kind: 'data' as const, name: '' }, room: wrap };
    const [problem] = found('text-to-decide', layer({ id: 'a', words: '12 €', says }));
    expect(problem.detail).toBe('what is the name of its data?');
  });
});

describe('what cannot be there', () => {
  it('is a text out of a component that gets smaller', () => {
    const says = { room: { lines: 1, tooLong: 'shrink' as const } };
    const [problem] = found('room-not-possible-here', layer({ id: 'a', words: 'Hi', says }));
    expect(problem.proposals).toHaveLength(2);
    const inside = layer({ id: 'a', words: 'Hi', component: 'Tag', says });
    expect(found('room-not-possible-here', inside)).toEqual([]);
  });

  it('is a copy that changes more than the lines of its component', () => {
    const main = layer({
      id: 'm',
      words: 'Hi',
      screen: null,
      component: 'Tag',
      says: { room: wrap },
    });
    const copy = (room: LayerData['room']) =>
      found(
        'room-not-possible-here',
        main,
        layer({ id: 'c', words: 'Hi', origins: ['m'], says: { room } }),
      );
    expect(copy({ lines: 2, tooLong: 'ellipsis' })).toEqual([]);
    expect(copy({ lines: 1, tooLong: 'shrink' })).toHaveLength(1);
  });

  it('is a layer that is not a component, clicked as a switch', () => {
    const says = {
      click: { kind: 'action' as const, description: 'Saves', as: 'switch' as const },
    };
    const [problem] = found('role-out-of-a-component', layer({ id: 'a', says }));
    const read = file({ layers: [layer({ id: 'a', says })] });
    const next = after(read, problem.proposals![0].writes);
    expect(seenOf(next, next.layers.get('a')!).data.click).toEqual({
      kind: 'action',
      description: 'Saves',
    });
    expect(found('role-out-of-a-component', layer({ id: 'a', component: 'Row', says }))).toEqual(
      [],
    );
  });

  it('is a key that is not a name for the code', () => {
    const text: TextData = { kind: 'fixed', key: 'Home.Pay now' };
    const read = file({
      layers: [layer({ id: 'a', words: 'Pay now', says: { text, room: wrap } })],
      strings: { 'Home.Pay now': { en: 'Pay now', es: 'Pagar' } },
    });
    const [problem, ...more] = problemsOf(read);
    expect(more).toEqual([]);
    const next = after(read, problem.proposals![0].writes);
    expect(Object.keys(next.strings)).toEqual(['home.pay_now']);
    expect(problemsOf(next)).toEqual([]);
  });

  it('is a token that is not in the file', () => {
    const pieces = [{ name: 'day', words: 'today', color: 'color.link', weight: 'weight.bold' }];
    const says = { text: { kind: 'fixed' as const, key: 'pay', pieces }, room: wrap };
    const raw = rawFile({ layers: [layer({ id: 'a', words: 'Pay today', says })] });
    const tokens = [{ name: 'color.link', type: 'color' as const, value: '#1f7a5c' }];
    const problems = problemsOf(readFile({ ...raw, tokens }));
    expect(problems.find(({ rule }) => rule === 'token-is-gone')?.detail).toBe('weight.bold');
  });
});

describe('the data of a library that cannot be read', () => {
  it('is told with its library, and its string is not made again here', () => {
    const says = { text: { kind: 'fixed' as const, key: 'pay' }, room: wrap };
    const data = { 'string:pay': 'Pay now', 'screen:far': '{}' };
    const read = file({
      layers: [layer({ id: 'a', words: 'Pay now', says })],
      libraries: [{ id: 'lib', name: 'Design system', data }],
    });
    expect(problemsOf(read).map(({ rule, where, title }) => [rule, where, title])).toEqual([
      ['unreadable', 'Design system', 'string:pay'],
      ['unreadable', 'Design system', 'screen:far'],
    ]);
  });
});
