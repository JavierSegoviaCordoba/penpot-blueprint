import { type Part, partNames } from '../format';
import { isMain, type Layer } from './file';

/** What only a component says, and its copies have. */
const ofMain: Part[] = ['native', 'responsive', 'variants', 'shared', 'notice'];
const ofText: Part[] = ['text', 'room'];

const allBut = (...parts: Part[]) => new Set(partNames.filter((part) => !parts.includes(part)));

const says = {
  main: allBut(...ofText, 'screen', 'list', 'progress'),
  screen: new Set<Part>(['screen', 'scroll', 'description']),
  text: new Set<Part>([...ofText, 'click', 'description']),
  /** The copy of a component can have a text that says more. */
  copiedText: new Set<Part>([...ofText, 'click', 'keyboard', 'effects', 'picture', 'description']),
  layer: allBut(...ofText, ...ofMain, 'screen'),
};

/** If a layer can say that part, where it is: whoever builds the app reads it only there. */
export function canSay(layer: Layer, part: Part): boolean {
  if (isMain(layer)) return says.main.has(part);
  if (layer.top) return says.screen.has(part);
  if (layer.kind === 'text') return says[layer.origins.length ? 'copiedText' : 'text'].has(part);
  return says.layer.has(part);
}
