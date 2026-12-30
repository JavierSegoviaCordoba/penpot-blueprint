/** Every currency by its code, as `EUR`. */
const codes = new Set(Intl.supportedValuesOf('currency'));

/** Only an amount of money, as `1,234.50 €` or `1,234.50 EUR`, and not a phrase with one. */
export function isAmount(words: string): boolean {
  let currencies = words.match(/\p{Sc}/gu)?.length ?? 0;
  const rest = words.replace(/\p{L}+/gu, (word) => {
    if (!codes.has(word)) return word;
    currencies++;
    return '';
  });
  return currencies === 1 && /\d/.test(rest) && !/\p{L}/u.test(rest);
}
