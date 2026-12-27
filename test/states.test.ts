import { describe, expect, it } from 'vitest';
import type { ScreenData } from '../src/format';
import { readFile } from '../src/model/file';
import { statesOf, statesOfScreen } from '../src/model/states';
import { layer, rawFile } from './files';

const screens = (all: Record<string, Partial<ScreenData>>) => {
  const ids = Object.keys(all);
  const layers = ids.map((id) => {
    const screen: ScreenData = { name: 'Trips', size: 'narrow', opens: 'page', ...all[id] };
    return layer({ id, screen: id, says: { screen } });
  });
  const boards = ids.map((id) => ({ id, name: id, page: 'App', width: 360 }));
  return readFile({ ...rawFile({ layers }), boards });
};

describe('the states of the screens', () => {
  it('are found once, with the number of screens, whatever their capital letters', () => {
    const file = screens({
      a: {},
      b: { state: 'Offline' },
      c: { state: 'Empty' },
      d: { name: 'Home', state: 'empty' },
    });
    expect(statesOf(file)).toEqual([
      { name: 'Empty', screens: 2 },
      { name: 'Offline', screens: 1 },
    ]);
  });

  it('of one screen are its boards for the same window, first the one without a state', () => {
    const file = screens({
      failed: { state: 'Failed' },
      empty: { state: 'Empty' },
      normal: {},
      wide: { state: 'Empty', size: 'wide' },
      other: { name: 'Home' },
    });
    const boards = statesOfScreen(file, file.layers.get('empty')!).map(({ board }) => board);
    expect(boards).toEqual(['normal', 'empty', 'failed']);
  });
});
