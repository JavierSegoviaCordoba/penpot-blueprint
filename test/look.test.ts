import { beforeEach, describe, expect, it, vi } from 'vitest';
import { drawingOf } from '../src/plugin/drawing';
import { lookOf } from '../src/plugin/look';

const at = { center: { x: 50, y: 20 }, width: 100, height: 40 };
const text = (id: string, fillOpacity: number | null) => ({
  ...at,
  id: `00000000-0000-0000-0000-${id}`,
  type: 'text',
  characters: `words of ${id.slice(-1)}`,
  fills: [{ fillColor: '#c92a1a', fillOpacity }],
});
const white = { fillColor: '#ffffff', fillOpacity: null };
const line = { strokeColor: '#3a8272', strokeOpacity: null, strokeWidth: 2 };
const card = {
  ...at,
  id: 'card',
  type: 'board',
  flex: { verticalSizing: 'auto' },
  fills: [white],
  strokes: [{ ...line, strokeAlignment: 'outer' }],
  children: [text('000000000002', 1), text('000000000001', null)],
};
let style = '.a {}';
const flags = { naturalChildOrdering: false };

beforeEach(() => {
  flags.naturalChildOrdering = false;
  style = '.a {}';
  vi.stubGlobal('penpot', {
    version: '2.20.0',
    flags,
    currentPage: { getShapeById: () => card, root: { id: 'root' } },
    generateMarkup: ([shape]: { id: string }[]) => shape.id.slice(-1),
    generateStyle: () => style,
    generateFontFaces: () => Promise.reject(new Error('no network')),
  });
});

describe('a box that Penpot gives as one vector', () => {
  it('has its layers in the order that they are seen, as Penpot gives them or turned', async () => {
    expect((await drawingOf('card'))!.opened.card.children).toEqual(['1', '2']);
    flags.naturalChildOrdering = true;
    expect((await drawingOf('card'))!.opened.card.children).toEqual(['2', '1']);
  });

  it('has its fill and its line, also when nobody wrote their opacity', () => {
    expect(lookOf([white] as never, [{ ...line, strokeAlignment: 'center' }] as never)).toEqual({
      background: 'linear-gradient(rgba(255, 255, 255, 1), rgba(255, 255, 255, 1))',
      boxShadow: '0 0 0 1px rgba(58, 130, 114, 1), inset 0 0 0 1px rgba(58, 130, 114, 1)',
    });
  });
});

it('has the words of the design, and which ones are inside of what was asked', async () => {
  const { words, seen } = (await drawingOf('card'))!;
  expect(Object.values(words)).toEqual(['words of 2', 'words of 1']);
  expect(seen).toEqual(Object.keys(words));
});

it('a text has the color that Penpot forgets, and only that one', async () => {
  const { css, fonts } = (await drawingOf('card'))!;
  expect(css).toBe('.a {}\n[class*="000000000001"] .text-node { color: rgba(201, 42, 26, 1) }');
  expect(fonts).toBe('');
});

describe('what Penpot 2.20 says wrong', () => {
  const [wrong, right] = ['start', 'end'].map((side) => `border-end-${side}-radius: 8px`);

  it('is put right in that version, and not in the ones after it', async () => {
    style = wrong;
    const old = (await drawingOf('card'))!;
    expect(old.css).toContain(right);
    expect(old.places.card).toEqual([0, 0]);
    for (const version of ['2.21.0', '3.0', 'develop']) {
      Object.assign(penpot, { version });
      const { css, places } = (await drawingOf('card'))!;
      expect(css).toContain(wrong);
      expect(places).toEqual({});
    }
  });
});
