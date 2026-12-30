import type { Shape, Text, Variants } from '@penpot/plugin-types';
import type { RawLayer } from '../bridge/messages';
import { boxOf } from './box';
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
  /** Something that it is in is not seen. */
  hidden: boolean;
}

export function placeOf(shape: Shape): Place {
  const board = boardOf(shape);
  const path: string[] = [];
  let hidden = false;
  for (let at = shape; at.id !== board.id && at.parent; at = at.parent) {
    path.unshift(at.parent.name);
    hidden ||= at.parent.hidden;
  }
  return { path, screen: isScreen(board) ? board.id : null, component: '', hidden };
}

export const isScreen = (shape: Shape) =>
  shape.type === 'board' && !shape.isComponentMainInstance() && !shape.isVariantContainer();

const hasPicture = (shape: Shape) =>
  shape.type === 'image' ||
  (Array.isArray(shape.fills) && shape.fills.some((fill) => !!fill.fillImage));

export function readLayer(
  shape: Shape,
  { path, screen, component, hidden }: Place,
  origins: Origins,
): RawLayer {
  const root = shape.isComponentRoot();
  const set = root && shape.isComponentMainInstance() ? setOf(shape) : undefined;
  const follows = origins.of(shape);
  return {
    id: shape.id,
    name: shape.name,
    kind: shape.type === 'text' || shape.type === 'board' ? shape.type : 'other',
    picture: hasPicture(shape),
    words: wordsOf(shape),
    ...(shape.type === 'text' && { box: boxOf(shape as Text) }),
    children: childrenOf(shape).length,
    path,
    screen,
    component: component || componentOf(shape),
    hidden: hidden || shape.hidden,
    root,
    variants: set ? variantsOf(set) : [],
    set: set?.id ?? '',
    link: linkOf(shape),
    origins: follows,
    ...(origins.lost.has(shape.id) && { lost: true }),
    data: rawOf(shape),
  };
}

const componentOf = (shape: Shape) =>
  shape.isComponentInstance() ? (shape.componentRoot()?.component()?.name ?? '') : '';

function setOf(shape: Shape): Variants | undefined {
  const component = shape.component();
  return (component?.isVariant() && component.variants) || undefined;
}

function variantsOf(variants: Variants): string[] {
  return variants.properties.flatMap((property) =>
    variants.currentValues(property).map((value) => `${property} = ${value}`),
  );
}
