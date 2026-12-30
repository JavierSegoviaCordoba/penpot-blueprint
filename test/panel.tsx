import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import type { RawLayer, Token } from '../src/bridge/messages';
import type { LayerData, Part } from '../src/format';
import { readFile, seenOf } from '../src/model/file';
import { OpenedContext } from '../src/ui/context';
import { partView } from '../src/ui/layer/parts';
import { rawFile } from './files';

const tokens: Token[] = [
  { name: 'type.body', type: 'typography', value: '16' },
  { name: 'type.small', type: 'typography', value: '12' },
  { name: 'motion.fast', type: 'number', value: '120' },
];

/** The panel of a part of the first layer, alone in the window, and what it writes. */
export function open(part: Part, ...layers: RawLayer[]) {
  cleanup();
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

export const pick = async (
  user: ReturnType<typeof userEvent.setup>,
  list: string,
  option: string,
) => {
  await user.click(screen.getByRole('combobox', { name: list }));
  await user.click(screen.getByRole('option', { name: new RegExp(option) }));
};
