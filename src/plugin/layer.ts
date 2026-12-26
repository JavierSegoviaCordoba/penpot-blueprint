import type { Shape, Text } from '@penpot/plugin-types';
import type { RawLayer, RawOrigin } from '../bridge/messages';
import { rawOf } from './data';
import { boardOf, childrenOf } from './shapes';

/** Where a layer is: what its parents already know, so they are not walked again for each one. */
export interface Place {
  path: string[];
  screen: string | null;
}

export function placeOf(shape: Shape): Place {
  const board = boardOf(shape);
  const path: string[] = [];
  for (let at = shape; at.id !== board.id && at.parent; at = at.parent)
    path.unshift(at.parent.name);
  return { path, screen: isScreen(board) ? board.id : null };
}

export const isScreen = (shape: Shape) =>
  shape.type === 'board' && !shape.isComponentMainInstance() && !shape.isVariantContainer();

const wordsOf = (shape: Shape) => (shape.type === 'text' ? (shape as Text).characters : '');

const hasPicture = (shape: Shape) =>
  shape.type === 'image' ||
  (Array.isArray(shape.fills) && shape.fills.some((fill) => fill.fillImage !== undefined));

export function readLayer(shape: Shape, { path, screen }: Place): RawLayer {
  const component = shape.isComponentInstance() ? shape.componentRoot()?.component() : undefined;
  const root = shape.isComponentRoot();
  return {
    id: shape.id,
    name: shape.name,
    kind: shape.type === 'text' || shape.type === 'board' ? shape.type : 'other',
    picture: hasPicture(shape),
    words: wordsOf(shape),
    children: childrenOf(shape).length,
    path,
    screen,
    component: component?.name ?? '',
    root,
    variants: root && shape.isComponentMainInstance() ? variantsOf(shape) : [],
    origins: originsOf(shape).map((origin) => origin.id),
    data: rawOf(shape),
  };
}

export const readOrigin = (shape: Shape): RawOrigin => ({
  id: shape.id,
  name: shape.name,
  words: wordsOf(shape),
  origins: originsOf(shape).map((origin) => origin.id),
  data: rawOf(shape),
});

/** The layers that a copy follows, the nearest first. */
export function originsOf(shape: Shape): Shape[] {
  const origins: Shape[] = [];
  let origin = shape.componentRefShape();
  while (origin && origins.length < 20) {
    origins.push(origin);
    origin = origin.componentRefShape();
  }
  return origins;
}

function variantsOf(shape: Shape): string[] {
  const component = shape.component();
  if (!component?.isVariant()) return [];
  const { variants } = component;
  if (!variants) return [];
  return variants.properties.flatMap((property) =>
    variants.currentValues(property).map((value) => `${property} = ${value}`),
  );
}
