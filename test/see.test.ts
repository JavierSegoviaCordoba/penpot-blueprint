import { describe, expect, it } from 'vitest';
import { encodePart } from '../src/format';
import { seenOf } from '../src/model/file';
import { file, layer } from './files';

const main = layer({
  id: 'main',
  words: 'Save',
  screen: null,
  says: { text: { kind: 'fixed', key: 'common.save' }, room: { lines: 1, tooLong: 'shrink' } },
});
const see = (copy: Parameters<typeof layer>[0]) => {
  const read = file({ layers: [main, layer({ origins: ['main'], ...copy })] });
  return seenOf(read, read.layers.get(copy.id)!);
};

describe('what a copy is', () => {
  it('is its component when nobody says another thing', () => {
    const seen = see({ id: 'copy', words: 'Save' });
    expect(seen.data).toEqual(seenOf(file({ layers: [main] }), { id: 'main' } as never).data);
    expect(seen.own.size).toBe(0);
  });

  it('does not take as its own the data that Penpot copied from the component', () => {
    const old = encodePart('main', { lines: 9, tooLong: 'ellipsis' });
    const seen = see({ id: 'copy', words: 'Save', data: { room: old } });
    expect(seen.data.room).toEqual({ lines: 1, tooLong: 'shrink' });
    expect(seen.own.has('room')).toBe(false);
  });

  it('keeps what was said of the copy that it was duplicated from', () => {
    const said = encodePart('another-copy', { lines: 2, tooLong: 'ellipsis' });
    const seen = see({ id: 'copy', words: 'Save', data: { room: said } });
    expect(seen.data.room).toEqual({ lines: 2, tooLong: 'ellipsis' });
    expect(seen.own.has('room')).toBe(true);
  });

  it('can take away what its component has', () => {
    expect(see({ id: 'copy', words: 'Save', says: { room: null } }).data.room).toBeNull();
  });

  it('needs its own key when it says other words', () => {
    expect(see({ id: 'copy', words: 'Send' }).data.text).toEqual({ kind: 'fixed', key: '' });
  });

  it('is chosen by the app as its component, also with other words', () => {
    const status = layer({
      id: 'status',
      words: 'Paid',
      screen: null,
      says: { text: { kind: 'fixed', key: 'status.paid', chosen: true } },
    });
    const copy = layer({ id: 'copy', words: 'Refunded', origins: ['status'] });
    const read = file({ layers: [status, copy] });
    expect(seenOf(read, read.layers.get('copy')!).data.text).toEqual({
      kind: 'fixed',
      key: '',
      chosen: true,
    });
  });

  it('follows a component of a library', () => {
    const copy = layer({ id: 'copy', words: 'Save', origins: ['main'] });
    const read = file({ layers: [copy], origins: [main] });
    expect(seenOf(read, read.layers.get('copy')!).data.room?.tooLong).toBe('shrink');
  });
});
