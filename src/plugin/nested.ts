import type { Shape } from '@penpot/plugin-types';
import { childrenOf } from './shapes';

/** It follows one, and nobody can say which. */
export const unknown = 'unknown';

/** What a layer follows in the component of one of the copies that have it: nothing if it was swapped. */
type Followed = Shape | typeof unknown | undefined;

interface Child {
  shape: Shape;
  id: string;
  name: string;
  type: string;
}

/**
 * The layer that one follows when it is in a copy inside another component. Penpot only looks for it in
 * the outer component, so a copy that was swapped, or that a main component has inside, follows nothing.
 *
 * What a layer follows is a child of what its parent follows, so what was found is kept: a big file has
 * thousands of layers in the same few copies.
 */
export class NestedOrigins {
  private readonly found = new Map<string, Followed[]>();
  private readonly children = new Map<string, Child[]>();

  of(shape: Shape): Followed {
    if (!shape.isComponentInstance()) return;
    const found = this.followedBy(shape);
    return (
      found.find((origin) => origin && origin !== unknown) ??
      (found.includes(unknown) ? unknown : undefined)
    );
  }

  /** One for each copy that has the layer, or is it, without the outer component. The outer ones go first. */
  private followedBy(shape: Shape): Followed[] {
    const known = this.found.get(shape.id);
    if (known) return known;
    const found: Followed[] = [];
    if (shape.parent && !shape.isComponentRoot()) {
      for (const main of this.followedBy(shape.parent)) found.push(this.nextOf(shape, main));
      if (shape.isComponentHead()) found.push(shape.component()?.mainInstance());
    }
    this.found.set(shape.id, found);
    return found;
  }

  /** The layer of `main`, that the parent of `shape` follows, in the same place as `shape`. */
  private nextOf(shape: Shape, main: Followed): Followed {
    if (!main || main === unknown) return main;
    const twin = this.twinOf(shape, main);
    if (!twin) return unknown;
    // It was swapped: its own component says it
    return componentIdOf(shape) === componentIdOf(twin) ? twin : undefined;
  }

  /**
   * By its name if only one has it, or by its place if all the others are the same ones there: a copy has
   * the layers of its component, in the same order. With any other difference, it is not known.
   */
  private twinOf(copy: Shape, main: Shape): Shape | undefined {
    const twins = this.childrenOf(main);
    const siblings = this.childrenOf(copy.parent!);
    const place = siblings.findIndex(({ id }) => id === copy.id);
    const me = siblings[place];
    if (!me) return;
    const named = twins.filter((twin) => isSame(twin, me));
    if (named.length === 1) return named[0].shape;
    const areTheSame =
      siblings.length === twins.length &&
      siblings.every((sibling, at) => at === place || isSame(sibling, twins[at]));
    return areTheSame && twins[place].type === me.type ? twins[place].shape : undefined;
  }

  private childrenOf(shape: Shape): Child[] {
    const known = this.children.get(shape.id);
    if (known) return known;
    const children = childrenOf(shape).map((child) => {
      const { id, name, type } = child;
      return { shape: child, id, name, type };
    });
    this.children.set(shape.id, children);
    return children;
  }
}

const isSame = (a: Child, b: Child) => a.name === b.name && a.type === b.type;

const componentIdOf = (shape: Shape) => (shape.isComponentHead() ? shape.component()?.id : '');
