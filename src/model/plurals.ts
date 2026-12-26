import type { Plural, PluralForm, Words } from '../format';

const order: PluralForm[] = ['zero', 'one', 'two', 'few', 'many', 'other'];

const everyday = [...Array(201).keys()];

/**
 * The forms that a language has: English has one and other, Polish has four, Japanese only one. A form
 * that is only for millions, as the `many` of Spanish, is not asked for.
 */
export function pluralFormsOf(language: string): PluralForm[] {
  const rules = new Intl.PluralRules(language);
  const used = new Set(everyday.map((number) => rules.select(number)));
  return order.filter((form) => form === 'other' || used.has(form));
}

/** Some numbers that use that form, to show what it is for. */
export function exampleOf(language: string, form: PluralForm): string {
  const rules = new Intl.PluralRules(language);
  const found = everyday.filter((number) => rules.select(number) === form);
  return found.length > 2 ? `${found[0]}, ${found[1]}…` : found.join(', ');
}

export const isPlural = (words: Words | undefined): words is Plural => typeof words === 'object';

export const mainForm = (words: Words | undefined): string =>
  (isPlural(words) ? words.other : words) ?? '';

export function isComplete(language: string, words: Words | undefined): boolean {
  if (!isPlural(words)) return !!words;
  return pluralFormsOf(language).every((form) => !!words[form]);
}

export function toPlural(language: string, words: Words | undefined): Plural {
  if (isPlural(words)) return words;
  const other = words ?? '';
  // Only what is known is written: the other forms stay missing until somebody says them.
  return pluralFormsOf(language).includes('one') ? { one: '', other } : { other };
}
