import { type Part, partNames } from '../format';
import { isMain, type Layer } from './file';

const parts = (...names: Part[]) => new Set<Part>([...names, 'description']);
const but = (...names: Part[]) => parts(...partNames.filter((part) => !names.includes(part)));

const says = {
  main: but('text', 'room', 'screen', 'list', 'progress'),
  screen: parts('screen', 'scroll'),
  text: parts('text', 'room', 'click'),
  /** A text of a copy can say more than the one of its component. */
  copiedText: parts('text', 'room', 'click', 'keyboard', 'effects', 'picture'),
  copy: parts(
    'click',
    'list',
    'scroll',
    'field',
    'keyboard',
    'effects',
    'picture',
    'custom',
    'navigation',
    'systemBar',
    'accessibleName',
  ),
  inComponent: parts(
    'click',
    'list',
    'scroll',
    'keyboard',
    'effects',
    'picture',
    'accessibleName',
    'progress',
  ),
  inScreen: parts('click', 'list', 'scroll', 'effects', 'calendar', 'navigation', 'picture'),
};

/** What a layer can say where it is: whoever builds the app reads it only there. */
function sayableBy(layer: Layer): Set<Part> {
  if (isMain(layer)) return says.main;
  if (layer.top) return says.screen;
  const isCopy = layer.root || layer.origins.length > 0;
  if (layer.kind === 'text') return isCopy ? says.copiedText : says.text;
  if (isCopy) return says.copy;
  return layer.component ? says.inComponent : says.inScreen;
}

export const canSay = (layer: Layer, part: Part) => sayableBy(layer).has(part);
