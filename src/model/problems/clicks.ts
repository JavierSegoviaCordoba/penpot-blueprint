import { type File, type Layer, seenOf } from '../file';
import { type Click, isChoice, type ScreenOf } from '../../format';
import { screenOf } from '../screens';
import { setPart } from '../writes';
import { aboutLayer, dataOf, eachLayer, type Fix, isAsked, type Rule, whereIs } from './problem';

/** The screen that a click goes to, or the one that it comes back to from outside. */
function screenIn(click: Click | null | undefined): ScreenOf | undefined {
  if (click?.kind === 'screen') return click;
  return click?.kind === 'outside' ? click.back : undefined;
}

/** The same click, whose screen has another name. */
function withName(click: Click, name: string): Click {
  if (click.kind === 'screen') return { ...click, name };
  if (click.kind !== 'outside' || !click.back) return click;
  return { ...click, back: { ...click.back, name } };
}

/** The name that the screen of a click has now, or nothing if it is gone. */
const screenNameOf = (file: File, click: ScreenOf) =>
  click.file && click.file !== file.raw.id
    ? file.elsewhere.get(click.id)?.name
    : file.boards.find((board) => board.id === click.id)?.name;

/** The prototype says already where it goes: back, or to a board that is a screen. */
const goesByPrototype = (file: File, { link }: Layer) =>
  link?.to === 'back' ||
  (link?.to === 'board' && file.boards.some((board) => board.id === link.id));

/** What the prototype says, as a click. */
function clicksOfPrototype(file: File, layer: Layer, { as }: Click): Fix[] {
  const { link } = layer;
  const role = as && { as };
  if (link?.to === 'web') {
    const click: Click = { kind: 'link', url: link.url, ...role };
    return [{ label: `Open ${link.url}`, writes: setPart(layer, 'click', click) }];
  }
  if (link?.to !== 'board' || !goesByPrototype(file, layer)) return [];
  const click: Click = { kind: 'screen', id: link.id, name: link.name, ...role };
  return [{ label: `Go to ${link.name}`, writes: setPart(layer, 'click', click) }];
}

export const undecidedClicks = eachLayer(
  'click-does-nothing',
  'Clicks that do nothing',
  (file, layer) => {
    const { click } = dataOf(file, layer);
    if (!click || !isAsked(layer)) return;
    const empty =
      (click.kind === 'undecided' && !isChoice(click.as) && !goesByPrototype(file, layer)) ||
      (click.kind === 'screen' && !click.id) ||
      (click.kind === 'action' && !click.description.trim()) ||
      (click.kind === 'link' && !click.url.trim()) ||
      (click.kind === 'outside' && !click.name.trim());
    return empty ? { proposals: clicksOfPrototype(file, layer, click) } : undefined;
  },
);

export const clicksToNowhere = eachLayer(
  'click-to-nowhere',
  'Clicks to a screen that is gone',
  (file, layer) => {
    const screen = screenIn(dataOf(file, layer).click);
    if (!screen?.id || screenNameOf(file, screen) !== undefined) return;
    return { detail: `${whereIs(file, layer)}: ${screen.name}` };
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
      const screen = screenIn(click);
      if (layer.aside || !own.has('click') || !click || !screen) return [];
      const name = screenNameOf(file, screen);
      if (name === undefined || name === screen.name) return [];
      return {
        ...aboutLayer(file, layer),
        detail: `${whereIs(file, layer)}: ${screen.name} is ${name} now`,
        autoFix: {
          label: `Use ${name}`,
          writes: setPart(layer, 'click', withName(click, name)),
        },
      };
    }),
};

/** Once somebody draws the screen, the click can go to it. */
export const clicksToDraw = eachLayer(
  'screen-to-draw',
  'Screens that are not drawn yet',
  (file, layer) => {
    const { click } = dataOf(file, layer);
    if (click?.kind !== 'missing') return;
    const { name, as } = click;
    const drawn = file.boards.filter(({ id }) => {
      const board = file.layers.get(id);
      return name && board && screenOf(file, board).name === name;
    });
    return {
      detail: [whereIs(file, layer), name].filter(Boolean).join(': '),
      proposals: drawn.slice(0, 2).map((board) => ({
        label: `Go to ${board.name}`,
        writes: setPart(layer, 'click', {
          kind: 'screen',
          id: board.id,
          name: board.name,
          ...(as && { as }),
        }),
      })),
    };
  },
);
