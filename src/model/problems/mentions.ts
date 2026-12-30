import type { FieldData, LayerData, Part, PartValue, Variants } from '../../format';
import { propertiesOf } from '../variants';

/** A variant, or one of the properties, that a part of a layer names. */
export interface Mention<P extends Part = Part> {
  /** What it is for, before the name of an answer. */
  label: string;
  said: string;
  /** The ones that it can be. */
  among: string[];
  /** The part can be without it. */
  canLeave?: true;
  /** The part, with that name in the place of this one, or without it. */
  put(value: PartValue<P>, name: string | undefined): PartValue<P>;
}

export type Naming = 'variants' | 'field' | 'responsive';
export const naming: Naming[] = ['variants', 'field', 'responsive'];

/** Every name of the variants that the part says. `all` are the ones of the component. */
export function mentionsOf(part: Naming, data: LayerData, all: string[]): Mention[] {
  switch (part) {
    case 'variants':
      return data.variants ? ofVariants(data.variants, all) : [];
    case 'field':
      return data.field ? ofField(data.field, all) : [];
    case 'responsive':
      return data.responsive ? ofResponsive(data.responsive.variant, all) : [];
  }
}

function ofVariants(variants: Variants, all: string[]): Mention[] {
  const drawn = [
    ['selected', 'Chosen'],
    ['disabled', "Can't be used"],
  ] as const;
  const properties = [...propertiesOf(all).keys()];
  return [
    ...drawn.flatMap(([key, label]) =>
      mention<'variants'>(label, variants[key], all, (value, name) => ({ ...value, [key]: name })),
    ),
    ...[...new Set(variants.chosenByApp)].map((said): Mention<'variants'> => ({
      label: 'The app changes',
      said,
      among: properties,
      canLeave: true,
      put: (value, name) => withProperty(value, said, name),
    })),
  ] as Mention[];
}

function withProperty(variants: Variants, said: string, name: string | undefined): Variants {
  const { chosenByApp = [], ...rest } = variants;
  const names = chosenByApp.flatMap((one) => (one === said ? (name ?? []) : one));
  return names.length ? { ...rest, chosenByApp: [...new Set(names)] } : rest;
}

const ofField = (field: FieldData, all: string[]) =>
  (
    [
      ['focusedVariant', 'While writing'],
      ['errorVariant', 'With an error'],
    ] as const
  ).flatMap(([key, label]) =>
    mention<'field'>(label, field[key], all, (value, name) => ({ ...value, [key]: name })),
  ) as Mention[];

const ofResponsive = (said: string, all: string[]) =>
  mention<'responsive'>('Responsive', said, all, (value, name) => ({
    variant: name ?? value.variant,
  })) as Mention[];

const mention = <P extends Part>(
  label: string,
  said: string | undefined,
  among: string[],
  put: Mention<P>['put'],
): Mention<P>[] => (said ? [{ label, said, among, put }] : []);
