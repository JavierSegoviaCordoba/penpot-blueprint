import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Write } from '../src/bridge/messages';
import { rawOf, revision, write } from '../src/plugin/data';

/** Something of Penpot that keeps data. */
function holder(id: string) {
  const data = new Map<string, string>();
  return {
    id,
    data,
    getSharedPluginData: (_: string, key: string) => data.get(key) ?? '',
    getSharedPluginDataKeys: () => [...data.keys()],
    setSharedPluginData: (_: string, key: string, value: string) => void data.set(key, value),
  };
}

const layer = holder('layer');
const file = Object.assign(holder('file'), { pages: [] });
const change = (rest: Partial<Write>): Write => ({
  target: 'layer',
  key: 'click',
  value: 'mine',
  was: null,
  ...rest,
});

beforeEach(() => {
  Object.assign(revision, { seen: '', program: '' });
  layer.data.clear();
  file.data.clear();
  vi.stubGlobal('penpot', {
    currentFile: file,
    currentPage: { getShapeById: (id: string) => (id === 'layer' ? layer : null) },
    history: { undoBlockBegin: () => Symbol(), undoBlockFinish: () => {} },
  });
});

describe('writing in the file', () => {
  it('writes when everything is as the window saw it', () => {
    expect(write([change({}), change({ target: 'file', key: 'languages' })])).toEqual({
      result: 'done',
    });
    expect(rawOf(layer as never)).toEqual({ click: 'mine' });
    expect(rawOf(file as never).languages).toBe('mine');
  });

  it('writes nothing when somebody changed one of the things first', () => {
    layer.data.set('click', 'of another person');
    expect(write([change({ target: 'file', key: 'languages' }), change({})])).toEqual({
      result: 'changed',
    });
    expect(rawOf(layer as never)).toEqual({ click: 'of another person' });
    expect(rawOf(file as never)).toEqual({});
  });

  it('writes nothing when the layer is gone', () => {
    expect(write([change({ target: 'gone' })])).toEqual({ result: 'changed' });
  });

  it('puts back what it wrote when Penpot fails in the middle', () => {
    layer.data.set('click', 'old');
    vi.spyOn(file, 'setSharedPluginData').mockImplementationOnce(() => {
      throw new Error('no room');
    });
    const writes = [change({ was: 'old' }), change({ target: 'file', key: 'languages' })];
    expect(write(writes)).toMatchObject({ result: 'failed', why: 'Error: no room' });
    expect(rawOf(layer as never)).toEqual({ click: 'old' });
  });

  it('forgets what is taken away', () => {
    layer.data.set('click', 'old');
    expect(write([change({ value: null, was: 'old' })])).toEqual({ result: 'done' });
    expect(rawOf(layer as never)).toEqual({});
  });

  it('knows the changes of the others from its own ones', () => {
    write([change({})]);
    expect(revision.isNew()).toBe(false);
    file.data.set('revision', 'of another program');
    expect(revision.isNew()).toBe(true);
    expect(revision.isNew()).toBe(false);
  });

  it('knows that a program wrote, also when its revision was lost under the one of here', () => {
    file.data.set('program', 'penpot-cli');
    write([change({})]);
    expect(revision.isNew()).toBe(true);
    expect(revision.isNew()).toBe(false);
  });
});
