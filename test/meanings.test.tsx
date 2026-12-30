import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Piece } from '../src/format';
import { OpenedContext } from '../src/ui/context';
import { partView } from '../src/ui/layer/parts';
import { PiecePanel } from '../src/ui/layer/parts/PiecePanel';
import { file, layer } from './files';
import { open, pick } from './panel';

afterEach(cleanup);

describe('the data that is a number', () => {
  it('is said in its text, and stays with another name', async () => {
    const text = { kind: 'data' as const, name: 'count' };
    const plain = open('text', layer({ id: 'a', words: '3', says: { text } }));
    await plain.user.click(screen.getByRole('switch', { name: /It is a number/ }));
    expect(plain.set).toHaveBeenLastCalledWith('text', { ...text, number: true });

    const number = { ...text, number: true as const };
    const { set, user } = open('text', layer({ id: 'a', words: '3', says: { text: number } }));
    await user.type(screen.getByRole('textbox', { name: 'Name of the data' }), 's{Enter}');
    expect(set).toHaveBeenLastCalledWith('text', { ...number, name: 'counts' });
    await user.click(screen.getByRole('switch', { name: /It is a number/ }));
    expect(set.mock.lastCall![1]).toEqual(text);
  });

  it('is said in a piece that the app puts, and goes away with it', async () => {
    const onChange = vi.fn();
    const show = (piece: Piece) => {
      cleanup();
      render(
        <OpenedContext value={{ file: file(), problems: [], selected: [], theme: 'light' }}>
          <PiecePanel words="3" piece={piece} taken={[]} onChange={onChange} />
        </OpenedContext>,
      );
    };
    const count = { name: 'count', words: '3', color: 'color.primary' };
    show(count);
    expect(screen.queryByRole('switch', { name: /It is a number/ })).toBeNull();
    show({ ...count, data: true });
    await userEvent.click(screen.getByRole('switch', { name: /It is a number/ }));
    expect(onChange).toHaveBeenLastCalledWith({ ...count, data: true, number: true });
    show({ ...count, data: true, number: true });
    await userEvent.click(screen.getByRole('switch', { name: /The app puts it/ }));
    expect(onChange).toHaveBeenLastCalledWith(count);
  });
});

it('the part that fills has a side that grows, and is not the whole component', async () => {
  const fill = layer({ id: 'a', kind: 'other', says: { progress: 'width' } });
  const { set, user } = open('progress', fill);
  await user.click(screen.getByRole('button', { name: 'Height' }));
  expect(set).toHaveBeenLastCalledWith('progress', 'height');
  const { fits } = partView('progress');
  const main = layer({ id: 'main', root: true, screen: null });
  const read = file({ layers: [fill, main] });
  expect([...read.layers.values()].map(fits)).toEqual([true, false]);
});

describe('what the variants mean', () => {
  const chip = layer({
    id: 'a',
    root: true,
    screen: null,
    variants: ['checked = yes', 'checked = no', 'tone = soft', 'tone = strong'],
    says: { variants: { chosenByApp: ['size'] } },
  });

  it('is picked from the ones of the component, and nothing is said before', async () => {
    const { fits, start } = partView('variants');
    const read = file({ layers: [chip] }).layers.get('a')!;
    expect([fits(read), start!(read)]).toEqual([true, {}]);
    const { set, user } = open('variants', chip);
    await pick(user, 'Chosen', 'checked = yes');
    expect(set).toHaveBeenLastCalledWith('variants', {
      chosenByApp: ['size'],
      selected: 'checked = yes',
    });
    await pick(user, "Can't be used", 'tone = soft');
    expect(set).toHaveBeenLastCalledWith('variants', {
      chosenByApp: ['size'],
      disabled: 'tone = soft',
    });
  });

  it('has the properties that the app changes, also one that is gone, to take it out', async () => {
    const { set, user } = open('variants', chip);
    expect(screen.getAllByRole('checkbox')).toHaveLength(3);
    await user.click(screen.getByRole('checkbox', { name: /tone/ }));
    expect(set).toHaveBeenLastCalledWith('variants', { chosenByApp: ['tone', 'size'] });
    await user.click(screen.getByRole('checkbox', { name: /size/ }));
    expect(set).toHaveBeenLastCalledWith('variants', { chosenByApp: undefined });
  });
});
