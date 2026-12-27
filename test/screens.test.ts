import { describe, expect, it } from 'vitest';
import type { LayerData } from '../src/format';
import { usesOf } from '../src/model/file';
import { problemsOf } from '../src/model/problems';
import { screenOf } from '../src/model/screens';
import { statesOf } from '../src/model/states';
import { setPart } from '../src/model/writes';
import { layersWith } from '../src/ui/file/LayersPage';
import { after, file, layer } from './files';

const label = { kind: 'fixed' as const, key: 'label' };
const goes = { kind: 'screen' as const, id: 'pay', name: 'Old payment' };

/** A screen, and a board with a component, a copy of it and a text. */
const before = file({
  layers: [
    layer({ id: 'home', name: 'Home' }),
    layer({ id: 'go', says: { click: { ...goes, name: 'Payment' } } }),
    layer({
      id: 'pay',
      name: 'Payment',
      screen: 'pay',
      says: { screen: { name: 'Payment', size: 'wide', opens: 'page', state: 'Failed' } },
    }),
    layer({ id: 'note', words: 'Ask Jane Doe', screen: 'pay' }),
    layer({ id: 'said', words: 'Label', screen: 'pay', says: { text: label } }),
    layer({ id: 'link', screen: 'pay', says: { click: goes } }),
    layer({ id: 'main', screen: 'pay', component: 'Tab', root: true, says: { click: goes } }),
  ],
  strings: { label: { en: 'Label', es: 'Etiqueta' } },
});
const say = (screen: LayerData['screen']) =>
  after(before, setPart(before.layers.get('pay')!, 'screen', screen));
const groupsOf = (read: typeof before) =>
  problemsOf(read).map(({ group, layers }) => [group, ...layers]);

describe('a board that is not a screen', () => {
  const read = say(null);

  it('is not among the screens, nor its state, its texts and its clicks', () => {
    expect(before.boards.map(({ id }) => id)).toEqual(['home', 'pay']);
    expect(read.boards.map(({ id }) => id)).toEqual(['home']);
    expect(statesOf(before)).toHaveLength(1);
    expect(statesOf(read)).toEqual([]);
    expect(usesOf(before, 'label')).toHaveLength(1);
    expect(usesOf(read, 'label')).toEqual([]);
    expect(layersWith(read, ['click']).map(({ id }) => id)).toEqual(['go', 'main']);
  });

  it('has nothing to fix, but a click cannot go to it', () => {
    expect(groupsOf(before)).toContainEqual(['Texts to decide', 'note']);
    expect(groupsOf(read)).toEqual([['Clicks to a screen that is gone', 'go']]);
  });

  it('can be a screen again, with its name and its width', () => {
    const { layers } = read;
    const again = screenOf(read, layers.get('pay')!);
    expect(again).toEqual({ name: 'Payment', size: 'narrow', opens: 'page' });
    const back = after(read, setPart(layers.get('pay')!, 'screen', again));
    expect(back.boards).toEqual(before.boards);
    expect(groupsOf(back)).toEqual(groupsOf(before));
  });
});
