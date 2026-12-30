import { type File, type Layer, seenOf } from '../file';
import { setPart } from '../writes';
import { aboutLayer, type Found, type Rule, sayersOf } from './problem';

const roleOf = (file: File, layer: Layer) => seenOf(file, layer).data.click?.as ?? 'button';

/** A variant without a click is not clicked, but the ones that have it are clicked in the same way. */
export const clickedDifferently: Rule = {
  id: 'variants-clicked-differently',
  group: 'Variants of a component that are clicked in different ways',
  find: (file) => [...file.sets.values()].flatMap((layers) => about(file, layers) ?? []),
};

function about(file: File, layers: Layer[]): Found | undefined {
  const clicked = layers.filter((layer) => seenOf(file, layer).data.click);
  const roles = [...new Set(clicked.map((layer) => roleOf(file, layer)))];
  if (roles.length < 2) return;
  return {
    ...aboutLayer(file, clicked[0]),
    detail: roles.join(', '),
    layers: clicked.map(({ id }) => id),
    proposals: roles.map((as) => ({
      label: `All as a ${as}`,
      writes: clicked
        .filter((layer) => roleOf(file, layer) !== as)
        .flatMap((layer) => setPart(layer, 'click', { ...seenOf(file, layer).data.click!, as })),
    })),
  };
}

/** Only a component can be a tab or a switch: it is what draws the states that they have. */
export const rolesOutOfComponents: Rule = {
  id: 'role-out-of-a-component',
  group: 'Clicks that only a component can have',
  find: (file) =>
    sayersOf(file, 'click').flatMap((layer) => {
      const as = roleOf(file, layer);
      const isInside = layer.kind !== 'text' && (layer.component || layer.origins.length);
      if (as === 'button' || isInside) return [];
      const { as: _, ...click } = seenOf(file, layer).data.click!;
      return {
        ...aboutLayer(file, layer),
        detail: `it is clicked as a ${as}: make it a copy of a component`,
        proposals: [{ label: 'As a button', writes: setPart(layer, 'click', click) }],
      };
    }),
};
