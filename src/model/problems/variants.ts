import type { Variants } from '../../format';
import { type File, isMain, type Layer, seenOf } from '../file';
import { isSameName, propertiesOf, propertyOf, valueOf } from '../variants';
import { setPart } from '../writes';
import { aboutLayer, type Fix, type Found, type Rule, whereIs } from './problem';

/** Something that is said of the variants, and that the component does not have. */
interface Gone {
  key: keyof Variants;
  said: string;
  /** The same one, only written in another way. */
  same: string[];
}

/** A variant changed its name, or somebody took it away. A copy knows only what its component says. */
export const goneVariants: Rule = {
  id: 'variant-is-gone',
  group: 'Variants that are not in the component',
  find: (file) =>
    [...file.layers.values()].flatMap((layer) => {
      const { data, own } = seenOf(file, layer);
      if (!data.variants || !own.has('variants') || !isMain(layer)) return [];
      const gone = goneIn(data.variants, layer.variants);
      return gone.length ? about(file, layer, data.variants, gone) : [];
    }),
};

function goneIn(variants: Variants, all: string[]): Gone[] {
  const lookFor = (key: Gone['key'], names: string[], said: string | undefined): Gone[] =>
    said === undefined || names.includes(said)
      ? []
      : [{ key, said, same: names.filter((name) => isSameName(name, said)) }];
  const properties = [...propertiesOf(all).keys()];
  return [
    ...lookFor('selected', all, variants.selected),
    ...lookFor('disabled', all, variants.disabled),
    ...[...new Set(variants.chosenByApp)].flatMap((one) => lookFor('chosenByApp', properties, one)),
  ];
}

function about(file: File, layer: Layer, variants: Variants, gone: Gone[]): Found {
  const found = {
    ...aboutLayer(file, layer),
    detail: `${whereIs(file, layer)}: ${gone.map(({ said }) => `“${said}”`).join(', ')}`,
  };
  const fix = (label: string, value: Variants): Fix => ({
    label,
    writes: setPart(layer, 'variants', value),
  });
  if (gone.every(({ same }) => same.length === 1)) {
    const label = `Use ${gone.map(({ same }) => same[0]).join(', ')}`;
    const value = gone.reduce((now, one) => withName(now, one, one.same[0]), variants);
    return { ...found, autoFix: fix(label, value) };
  }
  const proposals = gone.flatMap((one) =>
    answersOf(one, layer.variants).map((name) =>
      fix(said(one, name), withName(variants, one, name)),
    ),
  );
  return { ...found, proposals };
}

/** The other values of that property, or the same value of another one. A property can be left out. */
function answersOf({ key, said, same }: Gone, all: string[]): (string | undefined)[] {
  if (same.length) return same;
  if (key === 'chosenByApp') return [undefined];
  const values = all.filter((one) => isSameName(propertyOf(one), propertyOf(said)));
  const others = all.filter((one) => isSameName(valueOf(one), valueOf(said)));
  return (values.length ? values : others).slice(0, 3);
}

function said({ key, said }: Gone, name: string | undefined): string {
  if (key === 'selected') return `Chosen: ${name}`;
  if (key === 'disabled') return `Can't be used: ${name}`;
  return name ? `The app changes ${name}` : `Leave out ${said}`;
}

/** The same, with that name in the place of the one that is gone, or without it. */
function withName(variants: Variants, { key, said }: Gone, name: string | undefined): Variants {
  if (key !== 'chosenByApp') return { ...variants, [key]: name };
  const names = (variants.chosenByApp ?? []).flatMap((one) => (one === said ? (name ?? []) : one));
  const { chosenByApp: _, ...rest } = variants;
  return names.length ? { ...rest, chosenByApp: [...new Set(names)] } : rest;
}
