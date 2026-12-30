import { screenOf } from '../screens';
import { setPart } from '../writes';
import type { Rule } from './problem';

/** Until somebody says it, nothing is made of a board, and nothing of what is in it is asked. */
export const undecidedBoards: Rule = {
  id: 'board-to-decide',
  group: 'Boards to decide: is it a screen?',
  find: (file) =>
    file.undecided.flatMap(({ id, page }) => {
      const layer = file.layers.get(id);
      if (!layer) return [];
      return {
        title: layer.name,
        where: page,
        layers: [id],
        proposals: [
          { label: 'It is a screen', writes: setPart(layer, 'screen', screenOf(file, layer)) },
          { label: 'It is not', writes: setPart(layer, 'screen', null) },
        ],
      };
    }),
};
