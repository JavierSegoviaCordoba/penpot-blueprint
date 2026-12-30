import type { Shape } from '@penpot/plugin-types';
import { describe, expect, it } from 'vitest';
import { NestedOrigins } from '../src/plugin/nested';
import { Origins } from '../src/plugin/origins';

interface Sample {
  id: string;
  name?: string;
  type?: string;
  /** The main component of the copy. */
  of?: Shape;
  /** The outer component or copy. */
  root?: boolean;
  follows?: Shape;
  says?: Record<string, string>;
  children?: Shape[];
}

/** A layer as Penpot gives it to a plugin, with only what is read of the components. */
function shape({
  id,
  name = id,
  type = 'board',
  of,
  root,
  follows,
  says = {},
  children = [],
}: Sample) {
  const made = {
    id,
    name,
    type,
    characters: name,
    children,
    parent: null as Shape | null,
    isComponentInstance: () => true,
    isComponentHead: () => root || !!of,
    isComponentRoot: () => !!root,
    component: () => (of ? { id: `component of ${of.id}`, mainInstance: () => of } : null),
    componentRefShape: () => follows ?? null,
    getSharedPluginDataKeys: () => Object.keys(says),
    getSharedPluginData: (_: string, key: string) => says[key],
  } as unknown as Shape;
  for (const child of children) Object.assign(child, { parent: made });
  return made;
}

/** The id of the layer that it follows. */
const followedBy = (one: Shape) => {
  const origin = new NestedOrigins().of(one);
  return typeof origin === 'object' ? origin.id : origin;
};

const text = (id: string, name = 'label', more: Partial<Sample> = {}) =>
  shape({ id, name, type: 'text', ...more });

describe('the layer that a nested copy follows', () => {
  const button = () =>
    shape({ id: 'button', root: true, children: [text('icon', 'icon'), text('words')] });

  it('is the one of its own component when it was swapped', () => {
    const label = text('copy label');
    const swapped = shape({
      id: 'pay',
      of: button(),
      children: [text('copy icon', 'icon'), label],
    });
    shape({ id: 'card', root: true, children: [shape({ id: 'row', children: [swapped] })] });
    expect(followedBy(label)).toBe('words');
    expect(followedBy(swapped)).toBe('button');
  });

  it('is none for a layer that only the outer component has', () => {
    const own = text('own');
    shape({ id: 'card', root: true, children: [own] });
    expect(followedBy(own)).toBeUndefined();
  });

  it('is found by its place when the copy has another name', () => {
    const renamed = text('renamed', 'pay now');
    const copy = shape({ id: 'pay', of: button(), children: [text('copy icon', 'icon'), renamed] });
    shape({ id: 'card', root: true, children: [copy] });
    expect(followedBy(renamed)).toBe('words');
  });

  it('is found by its place among several with its name', () => {
    const twins = [text('first'), text('second')];
    const main = shape({ id: 'pair', root: true, children: [text('one'), text('two')] });
    shape({ id: 'card', root: true, children: [shape({ id: 'copy', of: main, children: twins })] });
    expect(twins.map((twin) => followedBy(twin))).toEqual(['one', 'two']);
  });

  it('is not guessed when the copy has other layers', () => {
    const added = text('added', 'more');
    const copy = shape({
      id: 'pay',
      of: button(),
      children: [text('copy label'), added, text('x')],
    });
    shape({ id: 'card', root: true, children: [copy] });
    expect(followedBy(added)).toBe('unknown');
    const origins = new Origins();
    expect(origins.of(added)).toEqual([]);
    expect([...origins.lost]).toEqual(['added']);
  });

  it('is not guessed by its place when another one has another name too', () => {
    const [a, b] = [text('a', 'pay'), text('b', 'now')];
    shape({
      id: 'card',
      root: true,
      children: [shape({ id: 'pay', of: button(), children: [a, b] })],
    });
    expect([a, b].map(followedBy)).toEqual(['unknown', 'unknown']);
  });

  it('is of the inner component when that one was swapped too', () => {
    const chip = shape({ id: 'chip', root: true, children: [text('chip words')] });
    const inside = shape({ id: 'inside', name: 'action', of: button(), children: [text('old')] });
    const row = shape({ id: 'row', root: true, children: [inside] });
    const label = text('label');
    const action = shape({ id: 'action', of: chip, children: [label] });
    shape({
      id: 'card',
      root: true,
      children: [shape({ id: 'line', of: row, children: [action] })],
    });
    expect(followedBy(label)).toBe('chip words');
  });

  it('gives what each component says, the nearest first', () => {
    const words = text('words', 'label', { says: { text: 'fixed' } });
    const main = shape({ id: 'button', root: true, children: [words] });
    const inside = text('inside');
    shape({
      id: 'bar',
      root: true,
      children: [shape({ id: 'pay', of: main, children: [inside] })],
    });
    const origins = new Origins();
    expect(origins.of(text('copy', 'label', { follows: inside }))).toEqual(['inside', 'words']);
    expect(origins.all().map(({ data }) => data)).toEqual([{}, { text: 'fixed' }]);
  });

  it('asks once for the component of a copy, however many layers it has', () => {
    let asked = 0;
    const names = ['a', 'b', 'c', 'd'];
    const main = shape({ id: 'main', root: true, children: names.map((name) => text(name, name)) });
    const layers = names.map((name) => text(`copy ${name}`, name));
    const copy = shape({ id: 'copy', of: main, children: layers });
    const component = copy.component();
    Object.assign(copy, { component: () => (asked++, component) });
    shape({ id: 'card', root: true, children: [copy] });
    const origins = new Origins();
    expect(layers.map((layer) => origins.of(layer))).toEqual(names.map((name) => [name]));
    expect(asked).toBe(1);
  });
});
