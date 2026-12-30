/** What a variant is of its component: `size = compact` is of the property `size`. */
export const propertyOf = (variant: string) => variant.split('=', 1)[0].trim();
export const valueOf = (variant: string) => variant.slice(variant.indexOf('=') + 1).trim();

/** The properties of a component, each one with its values. */
export function propertiesOf(variants: string[]): Map<string, string[]> {
  const properties = new Map<string, string[]>();
  for (const variant of variants) {
    const property = propertyOf(variant);
    properties.set(property, [...(properties.get(property) ?? []), valueOf(variant)]);
  }
  return properties;
}

/** The same name, written with other spaces or other capital letters. */
export const isSameName = (a: string, b: string) => plain(a) === plain(b);
const plain = (name: string) => name.replace(/\s/g, '').toLowerCase();
