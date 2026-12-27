import type { Shape } from '@penpot/plugin-types';
import { childrenOf } from './shapes';

/**
 * The layer that one follows when it is in a copy inside another component. Penpot only looks for it in
 * the outer component, so a copy that was swapped, or that a main component has inside, follows nothing.
 */
export function nestedOriginOf(shape: Shape): Shape | undefined {
  if (!shape.isComponentInstance()) return;
  for (const head of headsOf(shape)) {
    const origin = followed(shape, head);
    if (origin) return origin;
  }
}

/** The copies that have the layer, or itself, without the outer component. The outer ones go first. */
function headsOf(shape: Shape): Shape[] {
  const heads: Shape[] = [];
  for (let at: Shape | null = shape; at && !at.isComponentRoot(); at = at.parent)
    if (at.isComponentHead()) heads.unshift(at);
  return heads;
}

/** The layer of the main component of `head` in the same place as `shape`. */
function followed(shape: Shape, head: Shape): Shape | undefined {
  let main = head.component()?.mainInstance();
  for (const step of stepsTo(shape, head)) {
    main = main && twinOf(step, main);
    // It was swapped: its own component says it
    if (!main || componentIdOf(step) !== componentIdOf(main)) return;
  }
  return main;
}

function stepsTo(shape: Shape, head: Shape): Shape[] {
  const steps: Shape[] = [];
  for (let at: Shape = shape; at.id !== head.id && at.parent; at = at.parent) steps.unshift(at);
  return steps;
}

/** By its name, and by its place if there are several with it or if the copy has another one. */
function twinOf(copy: Shape, parent: Shape): Shape | undefined {
  const twins = childrenOf(parent);
  const named = twins.filter(({ name, type }) => name === copy.name && type === copy.type);
  if (named.length === 1) return named[0];
  const siblings = childrenOf(copy.parent);
  if (siblings.length !== twins.length) return;
  const twin = twins[siblings.findIndex(({ id }) => id === copy.id)];
  return twin?.type === copy.type && (!named.length || named.includes(twin)) ? twin : undefined;
}

const componentIdOf = (shape: Shape) => (shape.isComponentHead() ? shape.component()?.id : '');
