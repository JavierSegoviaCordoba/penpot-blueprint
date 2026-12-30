import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ToWindow } from '../src/bridge/messages';
import { Reader } from '../src/plugin/reader';
import { readLayer } from '../src/plugin/layer';
import { readPage } from '../src/plugin/scan';

vi.mock(import('../src/plugin/layer'), async (real) => ({ ...(await real()), readLayer: vi.fn() }));

const holder = { getSharedPluginData: () => '', getSharedPluginDataKeys: () => [] };
const root = { children: [], getSharedPluginDataKeys: () => [] };
const good = (id: string) => ({ id, name: id, root, ...holder });
const broken = {
  id: 'broken',
  get root() {
    throw new Error('Penpot cannot read it');
  },
};

function open(...pages: unknown[]) {
  const library = { local: { tokens: { sets: [], themes: [] } }, connected: [] };
  const currentFile = { id: 'file', name: 'Trips', pages, ...holder };
  vi.stubGlobal('penpot', { currentFile, currentPage: pages[0], library, theme: 'light' });
}

afterEach(() => void vi.unstubAllGlobals());

describe('reading the pages', () => {
  it('goes on after a page that cannot be read, and says why', async () => {
    open(broken, good('two'));
    const seen: ToWindow[] = [];
    const reader = new Reader((message) => seen.push(message));
    reader.readFile();
    await vi.waitFor(() =>
      expect(seen.at(-1)).toMatchObject({ type: 'page', page: { id: 'two' } }),
    );
    const why = 'Error: Penpot cannot read it';
    expect(seen).toContainEqual({ type: 'unread', page: 'broken', why });
  });

  it('rests between the layers only when it is asked to', async () => {
    const child = { id: 'a', name: 'a', type: 'rectangle', children: [], ...holder };
    vi.mocked(readLayer).mockReturnValue({ component: '', hidden: false } as never);
    const page = { ...good('one'), root: { ...root, children: [child, child] } } as never;
    const rest = vi.fn(() => undefined);
    await readPage(page, rest);
    expect(rest).toHaveBeenCalledTimes(2);
    vi.useFakeTimers();
    expect((await readPage(page)).layers).toHaveLength(2);
    vi.useRealTimers();
  });
});
