import type { Shape } from '@penpot/plugin-types';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { read } from '../src/cli/reader';
import { linkOf } from '../src/plugin/links';

const destination = { id: 'pay', name: 'Payment' };
const click = (action: object) => ({ trigger: 'click', action });
const shape = (...interactions: object[]) => ({ interactions }) as unknown as Shape;

afterEach(() => vi.unstubAllGlobals());

describe('the link of the prototype', () => {
  it.each(['navigate-to', 'open-overlay', 'toggle-overlay'])('is a board with %s', (type) => {
    expect(linkOf(shape(click({ type, destination })))).toEqual({ to: 'board', ...destination });
  });

  it('is a web, or back', () => {
    const url = 'https://example.com';
    expect(linkOf(shape(click({ type: 'open-url', url })))).toEqual({ to: 'web', url });
    expect(linkOf(shape(click({ type: 'previous-screen' })))).toEqual({ to: 'back' });
    expect(linkOf(shape(click({ type: 'close-overlay' })))).toEqual({ to: 'back' });
  });

  it('is only of a click, and to a board that is still there', () => {
    const action = { type: 'navigate-to', destination };
    expect(linkOf(shape())).toBeNull();
    expect(linkOf(shape({ trigger: 'mouse-enter', action }))).toBeNull();
    const gone = click({ type: 'navigate-to', destination: null });
    expect(linkOf(shape(gone))).toBeNull();
    expect(linkOf(shape(gone, click(action)))).toEqual({ to: 'board', ...destination });
  });

  it('is read by the program as by the window', async () => {
    const no = () => false;
    const board = {
      id: 'home',
      name: 'Home',
      type: 'board',
      width: 360,
      children: [],
      interactions: [click({ type: 'navigate-to', destination })],
      isComponentMainInstance: no,
      isVariantContainer: no,
      isComponentRoot: no,
      isComponentInstance: no,
      componentRefShape: () => null,
      getSharedPluginDataKeys: () => [],
    };
    const page = { id: 'page', name: 'App', root: { children: [board] } };
    const currentFile = {
      id: 'file',
      name: 'Shop',
      pages: [page],
      getSharedPluginDataKeys: () => [],
    };
    const tokens = { sets: [], themes: [] };
    const library = { connected: [], local: { tokens } };
    vi.stubGlobal('penpot', { currentFile, library });
    const { layers } = await read();
    expect(layers.map(({ id, link }) => [id, link])).toEqual([
      ['home', { to: 'board', ...destination }],
    ]);
  });
});
