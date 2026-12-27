import { describe, expect, it } from 'vitest';
import type { RawHeader, RawLayer, RawPage } from '../src/bridge/messages';
import { assemble, follow, type Known, nothingYet } from '../src/ui/follow';
import { layer } from './files';

const header: RawHeader = {
  id: 'file',
  name: 'Trips',
  data: {},
  libraries: [],
  tokens: [],
  pages: ['one', 'two'],
};
const page = (id: string, ...layers: RawLayer[]): RawPage => ({
  id,
  layers,
  origins: [],
  boards: [],
});
const file = (known: Known) => follow(known, { type: 'file', file: header, theme: 'light' });
const names = (known: Known) => assemble(known)?.layers.map((one) => one.name);

describe('what the window knows', () => {
  it('shows the selected layer before its page is read, and only once after it', () => {
    let known = file(nothingYet);
    known = follow(known, { type: 'layers', layers: [layer({ id: 'a' })], origins: [] });
    expect(names(known)).toEqual(['a']);
    known = follow(known, {
      type: 'page',
      page: page('one', layer({ id: 'a' }), layer({ id: 'b' })),
    });
    expect(names(known)).toEqual(['a', 'b']);
  });

  it('does not work again when a layer comes as it was', () => {
    const known = follow(file(nothingYet), { type: 'page', page: page('one', layer({ id: 'a' })) });
    expect(follow(known, { type: 'layers', layers: [layer({ id: 'a' })], origins: [] })).toBe(
      known,
    );
  });

  it('keeps the pages while the same file is read again, without the ones that are gone', () => {
    let known = file(nothingYet);
    for (const id of ['one', 'two']) {
      known = follow(known, { type: 'page', page: page(id, layer({ id: `in ${id}` })) });
    }
    const without = { ...header, pages: ['two'] };
    expect(names(follow(known, { type: 'file', file: without, theme: 'light' }))).toEqual([
      'in two',
    ]);
  });

  it('forgets everything with another file', () => {
    const known = follow(file(nothingYet), { type: 'page', page: page('one', layer({ id: 'a' })) });
    const other = { ...header, id: 'other' };
    expect(names(follow(known, { type: 'file', file: other, theme: 'light' }))).toEqual([]);
  });
});
