import { seenOf } from '../../model/file';
import { screenOf } from '../../model/screens';
import { setPart } from '../../model/writes';
import { opsOf } from '../data';
import { type BlueprintCommand, targetOf } from './command';

export const state: BlueprintCommand = {
  args: '<file> <board> [state]',
  summary: 'the state that a board draws of its screen: Empty, Failed… Without it, none',
  options: { of: ['screen', 'the name of the screen, if it is not the one of the board'] },
  writes: true,
  async run(c, [name, of, state]) {
    const { id, file, layer } = await targetOf(c, name, of);
    if (!layer.top || seenOf(file, layer).data.screen === null)
      return c.refuse(`"${layer.name}" is not a screen`);
    const { state: _, ...screen } = screenOf(file, layer);
    const screenName = typeof c.options.of === 'string' ? c.options.of : screen.name;
    const next = { ...screen, name: screenName, ...(state && { state }) };
    return c.write(id, opsOf(setPart(layer, 'screen', next)));
  },
};
