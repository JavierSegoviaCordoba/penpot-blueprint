/** Two values that say the same. The order of the keys of an object does not matter. */
export const same = (a: unknown, b: unknown) => sorted(a) === sorted(b);

/** A value as a text that is the same one for all the values that say the same. */
export const sorted = (value: unknown) =>
  JSON.stringify(value, (_, inside) =>
    inside && typeof inside === 'object' && !Array.isArray(inside)
      ? Object.fromEntries(Object.entries(inside).sort(([a], [b]) => (a < b ? -1 : 1)))
      : inside,
  );
