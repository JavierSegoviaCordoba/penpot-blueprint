import type { Part } from '../../format';
import { type File, isMain, type Layer, seenOf } from '../file';
import { canSay } from '../place';
import { resetPart } from '../writes';
import { aboutLayer, type Found, type Rule } from './problem';

/** Nobody reads it there, so it would be as if it was not said. */
export const misplacedParts: Rule = {
  id: 'said-in-another-place',
  group: 'Data in a layer that cannot have it',
  find: (file) =>
    [...file.layers.values()].flatMap((layer) => {
      if (layer.aside) return [];
      const { data, own } = seenOf(file, layer);
      return [...own].flatMap((part) => {
        const why = data[part] != null && whyNot(file, layer, part);
        return why ? foundIn(file, layer, part, why) : [];
      });
    }),
};

function whyNot(file: File, layer: Layer, part: Part): string | undefined {
  if (!canSay(layer, part)) return `it is ${kindOf(layer)}`;
  const { data, inherited } = seenOf(file, layer);
  if (part === 'scroll' && layer.top && data.scroll === 'horizontal') {
    return 'a whole screen only scrolls vertically: say it in the row that scrolls';
  }
  const hasShadow = data.effects?.glow === 'shadow';
  if (
    part === 'effects' &&
    !isMain(layer) &&
    hasShadow !== (inherited.effects?.glow === 'shadow')
  ) {
    return 'only a component says that its shadow has the color of its picture';
  }
}

function kindOf(layer: Layer): string {
  if (isMain(layer)) return 'a component';
  if (layer.top) return 'a whole screen';
  if (layer.kind === 'text') return 'a text';
  if (layer.origins.length) return 'a copy';
  return layer.component ? 'a layer of a component' : 'a layer of a screen';
}

const foundIn = (file: File, layer: Layer, part: Part, detail: string): Found => ({
  ...aboutLayer(file, layer),
  about: part,
  title: `${layer.name}: ${part}`,
  detail,
  proposals: [{ label: 'Take it away', writes: resetPart(layer, part) }],
});
