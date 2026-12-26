import { boardOf, findShape, pageOf } from './shapes';

/** Takes the person to a layer, in its page and with its whole board in view. */
export async function go(id: string): Promise<void> {
  const page = pageOf(id);
  if (!page) return;
  if (page.id !== penpot.currentPage?.id) await penpot.openPage(page);
  const shape = penpot.currentPage?.getShapeById(id);
  if (!shape) return;
  penpot.selection = [shape];
  penpot.viewport.zoomIntoView([boardOf(shape)]);
}

/** A small picture of a board. */
export async function pictureOf(id: string): Promise<number[] | undefined> {
  const shape = findShape(id);
  if (!shape) return;
  const scale = Math.min(1, 240 / Math.max(shape.width, 1));
  return Array.from(await shape.export({ type: 'png', scale }));
}
