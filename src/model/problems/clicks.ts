import { type File, seenOf } from '../file';
import { type Click, isChoice } from '../../format';
import { setPart } from '../writes';
import { aboutLayer, dataOf, eachLayer, type Rule, whereIs } from './problem';

/** The name that the screen of a click has now, or nothing if it is gone. */
const screenNameOf = (file: File, click: Extract<Click, { kind: 'screen' }>) =>
  click.file && click.file !== file.raw.id
    ? file.elsewhere.get(click.id)?.name
    : file.boards.find((board) => board.id === click.id)?.name;

export const undecidedClicks = eachLayer(
  'click-does-nothing',
  'Clicks that do nothing',
  (file, layer) => {
    const { click } = dataOf(file, layer);
    if (!click) return;
    const empty =
      (click.kind === 'undecided' && !isChoice(click.as)) ||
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
    if (screenNameOf(file, click) !== undefined) return;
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
      const name = screenNameOf(file, click);
      if (name === undefined || name === click.name) return [];
      return {
        ...aboutLayer(file, layer),
        detail: `${whereIs(file, layer)}: ${click.name} is ${name} now`,
        autoFix: {
          label: `Use ${name}`,
          writes: setPart(layer, 'click', { ...click, name }),
        },
      };
    }),
};
