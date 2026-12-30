import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { Drawing, ToPlugin, ToWindow } from '../src/bridge/messages';
import { OpenedContext } from '../src/ui/context';
import { PreviewView } from '../src/ui/preview/PreviewView';
import { file, layer } from './files';

const said = (id: string, words: string) =>
  layer({ id, words, says: { text: { kind: 'fixed', key: id } } });
const read = file({
  layers: [
    layer({ id: 'home', name: 'Home' }),
    layer({ id: 'card', name: 'Card' }),
    said('pay', 'Pay'),
    said('help', 'Help'),
    layer({ id: 'price', words: '12 €', says: { text: { kind: 'data', name: 'price' } } }),
  ],
  strings: { pay: { en: 'Pay now', es: 'Pagar ahora' }, help: { en: 'Help' } },
});

const text = (id: string, words: string) =>
  `<div id="html-text-node-${id}"><div class="paragraph-set"><p class="paragraph"><span class="text-node">${words}</span></p></div></div>`;
// The design says "Pay now" already, and the window has not read it again.
const drawing: Drawing = {
  id: 'home',
  name: 'Home',
  width: 360,
  height: 640,
  html: `<div>${text('pay', 'Pay now')}${text('help', 'Help')}${text('price', '12 €')}</div>`,
  css: '',
  fonts: '',
  places: {},
  opened: {},
  words: { pay: 'Pay now', help: 'Help', price: '12 €' },
  seen: ['pay', 'help', 'price'],
};

const asked: ToPlugin[] = [];
const come = (data: ToWindow) =>
  act(() => dispatchEvent(new MessageEvent('message', { data, source: parent })));
const drawn = () => document.querySelector('.canvas')!.shadowRoot!.querySelector('.board')!;
const view = (...selected: string[]) => (
  <OpenedContext value={{ file: read, problems: [], selected, theme: 'light' }}>
    <PreviewView />
  </OpenedContext>
);

beforeEach(() => {
  asked.length = 0;
  vi.spyOn(parent, 'postMessage').mockImplementation((message) => void asked.push(message));
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it('is the selected screen in the other language, and how many texts have no words in it', async () => {
  render(view('home'));
  expect(asked).toEqual([{ type: 'draw', id: 'home' }]);
  come({ type: 'drawing', of: 'home', drawing });
  expect(drawn().textContent).toBe('Pagar ahoraHelp12 €');
  expect(screen.getByText('text without Spanish').previousSibling!.textContent).toBe('1');

  await userEvent.click(screen.getByRole('button', { name: 'English' }));
  expect(drawn().textContent).toBe('Pay nowHelp12 €');
  expect(screen.queryByText(/without/)).toBeNull();
});

it('follows the selection, and counts only what is inside of it', () => {
  const { rerender } = render(view('home'));
  come({ type: 'drawing', of: 'home', drawing });
  rerender(view('card'));
  expect(asked.at(-1)).toEqual({ type: 'draw', id: 'card' });
  expect(screen.getByText('Card')).toBeTruthy();
  come({ type: 'drawing', of: 'card', drawing: { ...drawing, seen: ['pay'] } });
  expect(screen.queryByText(/without/)).toBeNull();
  rerender(view());
  expect(screen.getByText(/Select a screen/)).toBeTruthy();
});

it('is drawn again when the design is saved', () => {
  render(view('home'));
  come({ type: 'saved' });
  expect(asked).toHaveLength(2);
});

it('is larger, and small again when the person leaves', async () => {
  const { unmount } = render(view('home'));
  await userEvent.click(screen.getByRole('button', { name: 'Larger' }));
  expect(asked.at(-1)).toEqual({ type: 'size', large: true });
  unmount();
  await vi.waitFor(() => expect(asked.at(-1)).toEqual({ type: 'size', large: false }));
});

it('writes nothing and has no field', () => {
  render(view('home'));
  come({ type: 'drawing', of: 'home', drawing });
  expect(document.querySelector('input, textarea, select')).toBeNull();
  expect(asked.some(({ type }) => type === 'write')).toBe(false);
});

it('says why when it cannot be drawn', () => {
  render(view('home'));
  come({ type: 'drawing', of: 'home', why: 'no fonts' });
  expect(screen.getByText('Penpot could not draw it. no fonts')).toBeTruthy();
});
