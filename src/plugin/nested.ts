import type { Shape } from '@penpot/plugin-types';
import { childrenOf } from './shapes';

/**
 * The layer that one follows when it is in a copy inside another component. Penpot only looks for it in
 * the outer component, so a copy that was swapped, or that a main component has inside, follows nothing.
 */
export function nestedOriginOf(shape: Shape): Shape | typeof unknown | undefined {
  if (!shape.isComponentInstance()) return;
  let isUnknown = false;
  for (const head of headsOf(shape)) {
    const origin = followed(shape, head);
    if (origin && origin !== unknown) return origin;
    isUnknown ||= origin === unknown;
  }
  return isUnknown ? unknown : undefined;
}

/** It follows one, and nobody can say which. */
export const unknown = 'unknown';

/** The copies that have the layer, or itself, without the outer component. The outer ones go first. */
function headsOf(shape: Shape): Shape[] {
  const heads: Shape[] = [];
  for (let at: Shape | null = shape; at && !at.isComponentRoot(); at = at.parent)
    if (at.isComponentHead()) heads.unshift(at);
  return heads;
}

/** The layer of the main component of `head` in the same place as `shape`. */
function followed(shape: Shape, head: Shape): Shape | typeof unknown | undefined {
  let main = head.component()?.mainInstance();
  for (const step of stepsTo(shape, head)) {
    if (!main) return;
    main = twinOf(step, main);
    if (!main) return unknown;
    // It was swapped: its own component says it
    if (componentIdOf(step) !== componentIdOf(main)) return;
  }
  return main;
}

function stepsTo(shape: Shape, head: Shape): Shape[] {
  const steps: Shape[] = [];
  for (let at: Shape = shape; at.id !== head.id && at.parent; at = at.parent) steps.unshift(at);
  return steps;
}

/**
 * By its name if only one has it, or by its place if all the others are the same ones there: a copy has
 * the layers of its component, in the same order. With any other difference, it is not known.
 */
function twinOf(copy: Shape, parent: Shape): Shape | undefined {
  const twins = childrenOf(parent);
  const named = twins.filter((twin) => isSame(twin, copy));
  if (named.length === 1) return named[0];
  const siblings = childrenOf(copy.parent);
  const place = siblings.findIndex(({ id }) => id === copy.id);
  const areTheSame =
    siblings.length === twins.length &&
    siblings.every((sibling, at) => at === place || isSame(sibling, twins[at]));
  return areTheSame && twins[place]?.type === copy.type ? twins[place] : undefined;
}

const isSame = (a: Shape, b: Shape) => a.name === b.name && a.type === b.type;

const componentIdOf = (shape: Shape) => (shape.isComponentHead() ? shape.component()?.id : '');
