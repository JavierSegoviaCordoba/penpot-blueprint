import type { Board, Group, Shape, Text } from '@penpot/plugin-types';
import type { Drawing, OpenedBox } from '../bridge/messages';
import { withItsCorners } from './corners';
import { forgottenColor, listOf, lookOf } from './look';
import { boardOf, childrenOf, findShape } from './shapes';
import { isUpTo } from './version';

/** The board where a layer is, as the HTML that Penpot itself makes of it. It only reads. */
export async function drawingOf(id: string): Promise<Drawing | undefined> {
  const shape = findShape(id);
  if (!shape) return;
  const board = boardOf(shape);
  const { colors, ...found } = look(board);
  const html = markupOf(board);
  const styles = penpot.generateStyle([board], { type: 'css', includeChildren: true });
  const css = [withItsCorners(styles), ...colors].join('\n');
  // Without its fonts it is still a view.
  const fonts = await penpot.generateFontFaces([board]).catch(() => '');
  const { name, width, height } = board;
  const seen = within(shape).flatMap(({ id, type }) => (type === 'text' ? [id] : []));
  return { id: board.id, name, width, height, html, css, fonts, ...found, seen };
}

const markupOf = (shape: Shape) => penpot.generateMarkup([shape], { type: 'html' });

/** A layer and all that is seen inside. */
const within = (shape: Shape): Shape[] => [
  shape,
  ...childrenOf(shape)
    .filter((child) => !child.hidden)
    .flatMap(within),
];

/** What Penpot does not say in its HTML, or says wrong. */
function look(board: Shape) {
  const places: Drawing['places'] = {};
  const opened: Drawing['opened'] = {};
  const words: Drawing['words'] = {};
  const colors: string[] = [];
  // TODO: take it away when Penpot puts in its place the drawing of a layer with a line around it
  const isMisplaced = isUpTo(2, 20);
  for (const shape of within(board)) {
    const { id, center, width, height } = shape;
    if (shape.type === 'text') {
      const { characters, fills } = shape as Text;
      words[id] = characters;
      const color = forgottenColor(fills);
      if (color) colors.push(`[class*="${id.slice(24)}"] .text-node { color: ${color} }`);
    } else if (isMisplaced) places[id] = [center.x - width / 2, center.y - height / 2];
    if (isOneVector(shape) && hasText(shape)) opened[id] = openedOf(shape);
  }
  return { places, opened, words, colors };
}

const hasText = (shape: Shape): boolean =>
  childrenOf(shape).some((child) => !child.hidden && (child.type === 'text' || hasText(child)));

/** What Penpot cannot say in CSS is a vector in its HTML, with everything that is inside. */
function isOneVector(shape: Shape): boolean {
  if (shape.type === 'group') return !(shape as Group).isMask();
  if (shape.type !== 'board') return false;
  const strokes = listOf(shape.strokes);
  return (
    listOf(shape.fills).length > 1 ||
    strokes.length > 1 ||
    (strokes.length === 1 && strokes[0].strokeAlignment !== 'inner')
  );
}

/** Its layers apart, so that their words can be others, and its own look in CSS. */
function openedOf(shape: Shape): OpenedBox {
  const children = childrenOf(shape).filter((child) => !child.hidden);
  const board = shape.type === 'board' ? (shape as Board) : undefined;
  const layout = board?.flex ?? board?.grid;
  // Penpot keeps the layers of a layout from the last one to the first, and can give them already turned.
  const turned = board?.flex && penpot.flags.naturalChildOrdering;
  if (layout && !turned) children.reverse();
  return {
    children: children.map(markupOf),
    style: {
      ...(layout?.horizontalSizing === 'auto' && { width: 'auto' }),
      ...(layout?.verticalSizing === 'auto' && { height: 'auto' }),
      ...(board && lookOf(board.fills, board.strokes)),
    },
  };
}
