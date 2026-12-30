import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import type { Write } from '../src/bridge/messages';
import { save } from '../src/ui/bridge';
import { OpenedContext } from '../src/ui/context';
import { LayerView } from '../src/ui/layer/LayerView';
import { file, layer } from './files';

vi.mock(import('../src/ui/bridge'), async (real) => ({ ...(await real()), save: vi.fn() }));

it('asks a name for screen readers, and saves nothing until it is written', async () => {
  const user = userEvent.setup();
  const read = file({ layers: [layer({ id: 'a', name: 'arrow', component: 'Pager' })] });
  render(
    <OpenedContext value={{ file: read, problems: [], selected: ['a'], theme: 'light' }}>
      <LayerView />
    </OpenedContext>,
  );
  await user.click(screen.getByRole('button', { name: 'Add' }));
  await user.click(screen.getByRole('button', { name: 'Name for screen readers' }));
  const field = screen.getByRole('textbox', { name: 'Name for screen readers' });
  expect(field).toHaveProperty('value', '');
  expect(save).not.toHaveBeenCalled();
  await user.type(field, 'Previous day{Enter}');
  const [[[write]]] = vi.mocked(save).mock.calls as [[Write[]]];
  expect(JSON.parse(write.value!).value).toBe('Previous day');
});
