import type { Write } from '../bridge/messages';
import type { LayerData, Part } from '../format';
import { type File, isMain, type Layer } from './file';
import { resetPart, setPart } from './writes';

/**
 * What is said of the whole component: a copy knows only its own variant, so all of them say it. A click
 * is not here, as a variant that can't be used has none.
 */
export const ofAll: Part[] = [
  'variants',
  'field',
  'keyboard',
  'effects',
  'scroll',
  'native',
  'responsive',
  'calendar',
  'custom',
  'navigation',
  'shared',
  'notice',
  'systemBar',
  'accessibleName',
];

/** All the variants of a component, or only itself if it has none. */
export const togetherWith = (file: File, layer: Layer): Layer[] =>
  (isMain(layer) && file.sets.get(layer.set)) || [layer];

const saying = (file: File, layer: Layer, part: Part) =>
  ofAll.includes(part) ? togetherWith(file, layer) : [layer];

/** Says a part of a layer, or of all the variants of its component if it is of all of them. */
export const say = <P extends Part>(file: File, layer: Layer, part: P, value: LayerData[P]) =>
  saying(file, layer, part).flatMap((one): Write[] => setPart(one, part, value));

/** The same, to say nothing of its own. */
export const unsay = (file: File, layer: Layer, part: Part): Write[] =>
  saying(file, layer, part).flatMap((one) => resetPart(one, part));
