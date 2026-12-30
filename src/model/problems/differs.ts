import type { Variants } from '../../format';
import { type File, type Layer, seenOf } from '../file';
import { sorted } from '../same';
import { setPart } from '../writes';
import { aboutLayer, type Found, type Rule } from './problem';
import { goneIn } from './variants';

/** A copy has what its own variant says, so all the variants of a component have to say the same. */
export const differentVariants: Rule = {
  id: 'variants-differ',
  group: 'Variants of a component that say different things',
  find: (file) => [...file.sets.values()].flatMap((layers) => about(file, layers) ?? []),
};

function about(file: File, layers: Layer[]): Found | undefined {
  const variantsOf = (layer: Layer) => seenOf(file, layer).data.variants ?? {};
  const all = Map.groupBy(layers, (layer) => plain(variantsOf(layer)));
  if (all.size < 2) return;
  const silent = all.get(plain({})) ?? [];
  const said = [...all]
    .filter(([key]) => key !== plain({}))
    .map(([, [first]]) => variantsOf(first));
  const fixes = said.map((value) => ({
    label: `Say in all: ${wordsOf(value)}`,
    // The ones that say it already stay as they are.
    writes: layers
      .filter((layer) => plain(variantsOf(layer)) !== plain(value))
      .flatMap((layer) => setPart(layer, 'variants', value)),
  }));
  const found = {
    ...aboutLayer(file, layers[0]),
    layers: layers.map(({ id }) => id),
    detail: silent.length
      ? `${silent.length} of its ${layers.length} variants say nothing`
      : `${said.length} different things in ${layers.length} variants`,
  };
  // A name that is gone is mended first: the others would get it too.
  const isRight = !goneIn('variants', { variants: said[0] }, layers[0].variants).length;
  return fixes.length === 1 && isRight
    ? { ...found, autoFix: fixes[0] }
    : { ...found, proposals: fixes };
}

/** The order of the properties does not matter. */
const plain = ({ chosenByApp, ...rest }: Variants) =>
  sorted({ ...rest, ...(chosenByApp && { chosenByApp: [...chosenByApp].sort() }) });

const wordsOf = ({ selected, disabled, chosenByApp }: Variants) =>
  [
    selected && `chosen with ${selected}`,
    disabled && `can't be used with ${disabled}`,
    chosenByApp && `the app changes ${chosenByApp.join(', ')}`,
  ]
    .filter(Boolean)
    .join('; ');
