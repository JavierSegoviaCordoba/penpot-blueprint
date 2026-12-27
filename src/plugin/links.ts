import type { Shape } from '@penpot/plugin-types';
import type { RawLink } from '../bridge/messages';

/** Where a click on a layer goes in the prototype of Penpot, without looking at what is inside it. */
export function linkOf({ interactions }: Shape): RawLink | null {
  for (const { trigger, action } of interactions) {
    if (trigger !== 'click') continue;
    switch (action.type) {
      case 'navigate-to':
      case 'open-overlay':
      case 'toggle-overlay':
        // Its board can be gone.
        if (!action.destination) continue;
        return { to: 'board', id: action.destination.id, name: action.destination.name };
      case 'open-url':
        return { to: 'web', url: action.url };
      case 'previous-screen':
      case 'close-overlay':
        return { to: 'back' };
    }
  }
  return null;
}
