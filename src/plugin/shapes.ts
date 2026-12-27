import type { Page, Shape, Text } from '@penpot/plugin-types';

export const childrenOf = (shape: Shape | null | undefined): Shape[] =>
  shape && 'children' in shape ? shape.children : [];

export const wordsOf = (shape: Shape) => (shape.type === 'text' ? (shape as Text).characters : '');

export function pageOf(id: string): Page | undefined {
  const here = penpot.currentPage;
  if (here?.getShapeById(id)) return here;
  return penpot.currentFile?.pages.find((page) => page.getShapeById(id));
}

export const findShape = (id: string): Shape | null => pageOf(id)?.getShapeById(id) ?? null;

/** The board of the page that has it, or itself. */
export function boardOf(shape: Shape): Shape {
  const parent = shape.parent;
  return !parent || !parent.parent ? shape : boardOf(parent);
}
