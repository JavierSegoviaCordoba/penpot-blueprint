import { seenOf } from '../file';
import { setPart } from '../writes';
import { aboutLayer, dataOf, eachLayer, type Rule, whereIs } from './problem';

export const undecidedClicks = eachLayer(
  'click-does-nothing',
  'Clicks that do nothing',
  (file, layer) => {
    const { click } = dataOf(file, layer);
    if (!click) return;
    const empty =
      click.kind === 'undecided' ||
      (click.kind === 'screen' && !click.id) ||
      (click.kind === 'action' && !click.description.trim()) ||
      (click.kind === 'link' && !click.url.trim());
    return empty ? {} : undefined;
  },
);

export const clicksToNowhere = eachLayer(
  'click-to-nowhere',
  'Clicks to a screen that is gone',
  (file, layer) => {
    const { click } = dataOf(file, layer);
    if (click?.kind !== 'screen' || !click.id) return;
    if (file.boards.some((board) => board.id === click.id)) return;
    return { detail: `${whereIs(file, layer)}: ${click.name}` };
  },
);

/** The click knows its screen by its id, so the name that it has now is the right one. */
export const clicksWithOldName: Rule = {
  id: 'click-with-old-name',
  group: 'Clicks with the old name of a screen',
  find: (file) =>
    // Where it is said, also inside a component: its copies have it from there.
    [...file.layers.values()].flatMap((layer) => {
      const { data, own } = seenOf(file, layer);
      const { click } = data;
      if (!own.has('click') || click?.kind !== 'screen') return [];
      const board = file.boards.find(({ id }) => id === click.id);
      if (!board || board.name === click.name) return [];
      return {
        ...aboutLayer(file, layer),
        detail: `${whereIs(file, layer)}: ${click.name} is ${board.name} now`,
        autoFix: {
          label: `Use ${board.name}`,
          writes: setPart(layer, 'click', { ...click, name: board.name }),
        },
      };
    }),
};
