import type { Shape } from '@penpot/plugin-types';
import type { RawOrigin } from '../bridge/messages';
import { rawOf } from './data';
import { NestedOrigins, unknown } from './nested';
import { wordsOf } from './shapes';

/**
 * The layers that the copies follow. Many copies follow the same one, and asking Penpot for it is what
 * takes most of the time, so each one is read only once.
 */
export class Origins {
  private readonly read = new Map<string, RawOrigin>();
  private readonly nested = new NestedOrigins();
  /** The layers that follow another one, and it is not known which. */
  readonly lost = new Set<string>();

  /** The ids of the layers that a copy follows, the nearest first. */
  of(shape: Shape): string[] {
    const origin = shape.componentRefShape() ?? this.nested.of(shape);
    if (origin === unknown) this.lost.add(shape.id);
    if (!origin || origin === unknown) return [];
    const known = this.read.get(origin.id);
    if (known) return [known.id, ...known.origins];
    // It is known before its own origins are asked, so that a circle has an end.
    const raw: RawOrigin = {
      id: origin.id,
      name: origin.name,
      words: wordsOf(origin),
      origins: [],
      data: rawOf(origin),
    };
    this.read.set(origin.id, raw);
    raw.origins = this.of(origin);
    return [raw.id, ...raw.origins];
  }

  all = () => [...this.read.values()];
}
