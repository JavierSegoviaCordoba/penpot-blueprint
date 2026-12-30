import type { LayerData } from '../../format';
import { type File, isMain, type Layer, seenOf } from '../file';
import { sorted } from '../same';
import { isSameName, propertyOf, valueOf } from '../variants';
import { setPart } from '../writes';
import { type Mention, mentionsOf, type Naming, naming } from './mentions';
import { aboutLayer, type Fix, type Found, type Rule, whereIs } from './problem';

/** Something that is said, and that the component does not have. */
interface Gone extends Mention {
  /** The same one, only written in another way. */
  same: string[];
}

/** A variant changed its name, or somebody took it away. */
export const goneVariants: Rule = {
  id: 'variant-is-gone',
  group: 'Variants that are not in the component',
  find: (file) =>
    naming.flatMap((part) =>
      [...togetherSaying(file, part).values()].flatMap((layers) => about(file, layers, part) ?? []),
    ),
};

/** The layers that say that part. The variants of a component that say the same go together. */
function togetherSaying(file: File, part: Naming): Map<string, Layer[]> {
  const saying = [...file.layers.values()].filter((layer) => {
    const { data, own } = seenOf(file, layer);
    return !layer.aside && own.has(part) && data[part];
  });
  return Map.groupBy(saying, (layer) =>
    [(isMain(layer) && layer.set) || layer.id, sorted(seenOf(file, layer).data[part])].join(' '),
  );
}

/** The ones of its component. A copy of a library does not know them. */
function variantsFor(file: File, layer: Layer): string[] | undefined {
  if (isMain(layer)) return layer.variants;
  const mains = layer.origins.flatMap((id) => file.layers.get(id) ?? []);
  return mains.find(isMain)?.variants;
}

export function goneIn(part: Naming, data: LayerData, all: string[]): Gone[] {
  return mentionsOf(part, data, all)
    .filter(({ said, among }) => !among.includes(said))
    .map((one) => ({ ...one, same: one.among.filter((name) => isSameName(name, one.said)) }));
}

function about(file: File, layers: Layer[], part: Naming): Found | undefined {
  const [layer] = layers;
  const { data } = seenOf(file, layer);
  const all = variantsFor(file, layer);
  const gone = all ? goneIn(part, data, all) : [];
  if (!all || !gone.length) return;
  const found = {
    ...aboutLayer(file, layer),
    ...(part !== 'variants' && { about: part, title: `${layer.name}: ${part}` }),
    detail: `${whereIs(file, layer)}: ${gone.map(({ said }) => `“${said}”`).join(', ')}`,
    layers: layers.map(({ id }) => id),
  };
  const fix = (label: string, value: LayerData[Naming]): Fix => ({
    label,
    writes: layers.flatMap((one) => setPart(one, part, value)),
  });
  const value = data[part]!;
  if (gone.every(({ same }) => same.length === 1)) {
    const label = `Use ${gone.map(({ same }) => same[0]).join(', ')}`;
    return {
      ...found,
      autoFix: fix(
        label,
        gone.reduce((now, one) => one.put(now, one.same[0]) as typeof now, value),
      ),
    };
  }
  const proposals = gone.flatMap((one) => [
    ...answersOf(one, all).map((name) =>
      fix(`${one.label}: ${name}`, one.put(value, name) as typeof value),
    ),
    ...(one.canLeave && !one.same.length
      ? [fix(`Leave out ${one.said}`, one.put(value, undefined) as typeof value)]
      : []),
  ]);
  return { ...found, proposals };
}

/** The other values of that property, or the same value of another one. */
function answersOf({ said, same, canLeave }: Gone, all: string[]): string[] {
  if (same.length || canLeave) return same;
  const values = all.filter((one) => isSameName(propertyOf(one), propertyOf(said)));
  const others = all.filter((one) => isSameName(valueOf(one), valueOf(said)));
  return (values.length ? values : others).slice(0, 3);
}
