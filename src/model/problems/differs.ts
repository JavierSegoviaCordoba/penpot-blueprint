import type { LayerData, Part, Variants } from '../../format';
import { ofAll } from '../component';
import { type File, type Layer, seenOf } from '../file';
import { sorted } from '../same';
import { setPart } from '../writes';
import { aboutLayer, type Fix, type Found, type Rule } from './problem';
import { goneIn } from './variants';

/** A copy has what its own variant says, so all the variants of a component have to say the same. */
export const differentVariants: Rule = {
  id: 'variants-differ',
  group: 'Variants of a component that say different things',
  find: (file) =>
    [...file.sets.values()].flatMap((layers) =>
      ofAll.flatMap((part) => about(file, layers, part) ?? []),
    ),
};

function about(file: File, layers: Layer[], part: Part): Found | undefined {
  const valueOf = (layer: Layer) => seenOf(file, layer).data[part] ?? undefined;
  const all = Map.groupBy(layers, (layer) => plain(part, valueOf(layer)));
  if (all.size < 2) return;
  const silent = all.get('') ?? [];
  const said = [...all].filter(([key]) => key).map(([, [first]]) => valueOf(first));
  const inAll = (label: string, value: LayerData[Part]): Fix => ({
    label,
    // The ones that say it already stay as they are.
    writes: layers
      .filter((layer) => plain(part, valueOf(layer)) !== plain(part, value))
      .flatMap((layer) => setPart(layer, part, value ?? null)),
  });
  const fixes = said.map((value) => inAll(`Say in all: ${wordsOf(part, value)}`, value));
  const found = {
    ...aboutLayer(file, layers[0]),
    ...(part !== 'variants' && { about: part, title: `${layers[0].name}: ${part}` }),
    layers: layers.map(({ id }) => id),
    detail: silent.length
      ? `${silent.length} of its ${layers.length} variants say nothing`
      : `${said.length} different things in ${layers.length} variants`,
  };
  // What the rest is can also be wrong where it is said.
  if (part !== 'variants') {
    return { ...found, proposals: [...fixes, ...(silent.length ? [inAll('In none', null)] : [])] };
  }
  // A name that is gone is mended first: the others would get it too.
  const variants = said[0] as Variants;
  const isRight = !goneIn('variants', { variants }, layers[0].variants).length;
  return fixes.length === 1 && isRight
    ? { ...found, autoFix: fixes[0] }
    : { ...found, proposals: fixes };
}

/** A value as a text, that is empty if it says nothing. */
function plain(part: Part, value: LayerData[Part]): string {
  if (value == null) return '';
  if (part !== 'variants') return sorted(value);
  // The order of the properties does not matter.
  const { chosenByApp, ...rest } = value as Variants;
  const all = { ...rest, ...(chosenByApp && { chosenByApp: [...chosenByApp].sort() }) };
  return Object.keys(all).length ? sorted(all) : '';
}

function wordsOf(part: Part, value: LayerData[Part]): string {
  if (part === 'variants') return meaningOf(value as Variants);
  if (value === true) return 'yes';
  if (typeof value !== 'object' || value === null) return `${value}`;
  if (Array.isArray(value)) return value.join(', ');
  return Object.entries(value)
    .map(([key, one]) => (one === true ? key : `${key} ${briefly(one)}`))
    .join(', ');
}
const briefly = (value: unknown) => (typeof value === 'string' ? value : JSON.stringify(value));

const meaningOf = ({ selected, disabled, chosenByApp }: Variants) =>
  [
    selected && `chosen with ${selected}`,
    disabled && `can't be used with ${disabled}`,
    chosenByApp && `the app changes ${chosenByApp.join(', ')}`,
  ]
    .filter(Boolean)
    .join('; ');
