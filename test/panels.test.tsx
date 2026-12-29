import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { RawLayer, Token } from '../src/bridge/messages';
import type { LayerData, Part } from '../src/format';
import { readFile, seenOf } from '../src/model/file';
import { OpenedContext } from '../src/ui/context';
import { partView } from '../src/ui/layer/parts';
import { layer, rawFile } from './files';

afterEach(cleanup);

const tokens: Token[] = [
  { name: 'type.body', type: 'typography', value: '16' },
  { name: 'type.small', type: 'typography', value: '12' },
  { name: 'motion.fast', type: 'number', value: '120' },
];

/** The panel of a part of the first layer, and what it writes. */
function open(part: Part, ...layers: RawLayer[]) {
  const file = readFile({ ...rawFile({ layers }), tokens });
  const one = file.layers.get(layers[0].id)!;
  const set = vi.fn<(part: Part, value: LayerData[Part]) => void>();
  const { Panel } = partView(part);
  render(
    <OpenedContext value={{ file, problems: [], selected: [one.id], theme: 'light' }}>
      <Panel layer={one} data={seenOf(file, one).data} set={set} />
    </OpenedContext>,
  );
  return { set, user: userEvent.setup() };
}
const pick = async (user: ReturnType<typeof userEvent.setup>, list: string, option: string) => {
  await user.click(screen.getByRole('combobox', { name: list }));
  await user.click(screen.getByRole('option', { name: new RegExp(option) }));
};

describe('what is picked and not written', () => {
  it('is the smallest typography of a text', async () => {
    const room = { lines: 1, tooLong: 'shrink' as const };
    const { set, user } = open('room', layer({ id: 'a', words: '120', says: { room } }));
    await pick(user, 'As small as', 'type.small');
    expect(set).toHaveBeenCalledWith('room', { ...room, smallest: 'type.small' });
  });

  it('is a text that takes all its lines, which has no number of them', async () => {
    const room = { lines: 2, tooLong: 'ellipsis' as const };
    const { set, user } = open('room', layer({ id: 'a', words: 'Lisbon', says: { room } }));
    await user.selectOptions(screen.getByRole('combobox', { name: 'Too long' }), 'More lines');
    expect(set).toHaveBeenCalledWith('room', { tooLong: 'wrap' });
    cleanup();
    open('room', layer({ id: 'a', words: 'Lisbon', says: { room: { tooLong: 'wrap' } } }));
    expect(screen.queryByText('Lines at most')).toBeNull();
  });

  it('is the time of the change of a field, when it has a variant for it', async () => {
    const field = { type: 'text' as const, focusedVariant: 'state = typing' };
    const { set, user } = open('field', layer({ id: 'a', says: { field } }));
    await pick(user, 'It changes in', 'motion.fast');
    expect(set).toHaveBeenCalledWith('field', { ...field, duration: 'motion.fast' });
    cleanup();
    open('field', layer({ id: 'a', says: { field: { type: 'text' } } }));
    expect(screen.queryByRole('combobox', { name: 'It changes in' })).toBeNull();
  });

  it('is what each key does, without the ones that another row says', async () => {
    const says = { keyboard: { arrowsStep: true as const, keys: { escape: 'dismiss' as const } } };
    const { set, user } = open('keyboard', layer({ id: 'a', says }));
    const list = screen.getByRole('combobox', { name: 'Another key' });
    expect([...list.querySelectorAll('option')].map((option) => option.textContent)).toEqual([
      'Choose a key',
      'Arrow left',
      'Arrow right',
      'Enter',
      'Tab',
      'Shift + Tab',
    ]);
    await user.selectOptions(list, 'Arrow right');
    expect(set).toHaveBeenLastCalledWith('keyboard', {
      arrowsStep: true,
      keys: { escape: 'dismiss', arrowRight: 'next' },
    });
    await user.selectOptions(screen.getByRole('combobox', { name: 'Escape' }), 'As always');
    expect(set).toHaveBeenLastCalledWith('keyboard', { arrowsStep: true, keys: undefined });
  });

  it('is where a click leaves the app to, among the places of the file', async () => {
    const help = { kind: 'outside' as const, name: 'Help center' };
    const { set, user } = open(
      'click',
      layer({ id: 'a', says: { click: { kind: 'outside', name: '' } } }),
      layer({ id: 'b', says: { click: help } }),
    );
    await pick(user, 'Goes to', 'Help center');
    expect(set).toHaveBeenLastCalledWith('click', help);
    await user.click(screen.getByRole('button', { name: 'Payment' }));
    const back = { id: 'pay', name: 'Payment' };
    expect(set).toHaveBeenLastCalledWith('click', { kind: 'outside', name: '', back });
  });

  it('is a screen that is not drawn, with a new name', async () => {
    const { set, user } = open(
      'click',
      layer({ id: 'a', says: { click: { kind: 'missing', as: 'tab' } } }),
    );
    await user.type(screen.getByRole('combobox', { name: 'Screen' }), 'Refunds{Enter}');
    expect(set).toHaveBeenLastCalledWith('click', { kind: 'missing', as: 'tab', name: 'Refunds' });
  });

  it('is what opens a screen from outside', async () => {
    const trips = { name: 'Trips', size: 'narrow' as const, opens: 'page' as const };
    const says = { screen: { ...trips, outside: true as const } };
    const { set, user } = open('screen', layer({ id: 'home', says }));
    await pick(user, 'What opens it', 'A notification');
    expect(set).toHaveBeenLastCalledWith('screen', { ...trips, outside: 'A notification' });
  });

  it('is that a board is not a screen, and then nothing else is asked', async () => {
    const { set, user } = open('screen', layer({ id: 'home', name: 'Home' }));
    expect(screen.getByRole('textbox', { name: 'Name of the screen' })).toBeTruthy();
    await user.click(screen.getByRole('switch', { name: /Not a screen/ }));
    expect(set).toHaveBeenLastCalledWith('screen', null);
    cleanup();
    const icons = layer({ id: 'home', name: 'Home', says: { screen: null } });
    const next = open('screen', icons);
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.getAllByRole('switch')).toHaveLength(1);
    await next.user.click(screen.getByRole('switch', { name: /Not a screen/ }));
    const page = { name: 'Home', size: 'narrow', opens: 'page' };
    expect(next.set).toHaveBeenLastCalledWith('screen', page);
  });

  it('is the shadow of a component with the color of its picture', async () => {
    const main = layer({ id: 'a', root: true, screen: null, says: { effects: {} } });
    const { set, user } = open('effects', main);
    const list = screen.getByRole('combobox', { name: 'Glow' });
    expect([...list.querySelectorAll('option')].map((option) => option.value)).toEqual([
      'none',
      'shadow',
    ]);
    await user.selectOptions(list, 'shadow');
    expect(set).toHaveBeenLastCalledWith('effects', { glow: 'shadow' });
  });

  it('is what an arrow is for who can not see it, first with the name of its layer', async () => {
    const arrow = layer({ id: 'a', name: 'Icons / previous-day', kind: 'board' });
    const file = readFile(rawFile({ layers: [arrow] }));
    const { fits, start } = partView('accessibleName');
    const one = file.layers.get('a')!;
    expect(fits(one)).toBe(true);
    expect(start!(one)).toBe('Previous day');

    const says = { accessibleName: 'Previous day' };
    const { set, user } = open('accessibleName', layer({ ...arrow, says }));
    const field = screen.getByRole('textbox', { name: 'Name for screen readers' });
    await user.clear(field);
    await user.type(field, 'The day before{Enter}');
    await user.tab();
    expect(set).toHaveBeenLastCalledWith('accessibleName', 'The day before');
  });
});

describe('what a picture does under the pointer', () => {
  it('is kept in one order, and left out with nothing', async () => {
    const thumb = layer({ id: 'a', picture: true, says: { effects: { hover: ['zoom'] } } });
    const { set, user } = open('effects', thumb);
    await user.click(screen.getByRole('switch', { name: /It shines under the pointer/ }));
    expect(set).toHaveBeenLastCalledWith('effects', { hover: ['shine', 'zoom'] });
    await user.click(screen.getByRole('switch', { name: /It comes closer under the pointer/ }));
    expect(set).toHaveBeenLastCalledWith('effects', { hover: undefined });
  });
});
