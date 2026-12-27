import type { Shape } from '@penpot/plugin-types';
import type { RawLayer } from '../bridge/messages';
import { rawOf } from './data';
import { linkOf } from './links';
import type { Origins } from './origins';
import { boardOf, childrenOf, wordsOf } from './shapes';

/** Where a layer is: what its parents already know, so they are not walked again for each one. */
export interface Place {
  path: string[];
  screen: string | null;
  /** The component that has it. Empty if it has to be looked for. */
  component: string;
}

export function placeOf(shape: Shape): Place {
  const board = boardOf(shape);
  const path: string[] = [];
  for (let at = shape; at.id !== board.id && at.parent; at = at.parent)
    path.unshift(at.parent.name);
  return { path, screen: isScreen(board) ? board.id : null, component: '' };
}

export const isScreen = (shape: Shape) =>
  shape.type === 'board' && !shape.isComponentMainInstance() && !shape.isVariantContainer();

const hasPicture = (shape: Shape) =>
  shape.type === 'image' ||
  (Array.isArray(shape.fills) && shape.fills.some((fill) => !!fill.fillImage));

export function readLayer(
  shape: Shape,
  { path, screen, component }: Place,
  origins: Origins,
): RawLayer {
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
    component: component || componentOf(shape),
    root,
    variants: root && shape.isComponentMainInstance() ? variantsOf(shape) : [],
    link: linkOf(shape),
    origins: origins.of(shape),
    data: rawOf(shape),
  };
}

const componentOf = (shape: Shape) =>
  shape.isComponentInstance() ? (shape.componentRoot()?.component()?.name ?? '') : '';

function variantsOf(shape: Shape): string[] {
  const component = shape.component();
  if (!component?.isVariant()) return [];
  const { variants } = component;
  if (!variants) return [];
  return variants.properties.flatMap((property) =>
    variants.currentValues(property).map((value) => `${property} = ${value}`),
  );
}
