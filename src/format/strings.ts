import { z } from 'zod';

/** With a number, a language can have a form for one, for a few, for many… `other` is always there. */
export const Plural = z.strictObject({
  zero: z.string().optional(),
  one: z.string().optional(),
  two: z.string().optional(),
  few: z.string().optional(),
  many: z.string().optional(),
  other: z.string(),
});
export type Plural = z.infer<typeof Plural>;
export type PluralForm = keyof Plural;

export const Words = z.union([z.string(), Plural]);
export type Words = z.infer<typeof Words>;

/** What a string says in each language: `{ "en": "Pay now", "es": "Pagar ahora" }`. */
export const Translations = z.record(z.string(), Words);
export type Translations = z.infer<typeof Translations>;

/** The first one is the language of the design. */
export const Languages = z.array(z.string().min(2)).min(1);
export const defaultLanguages = ['en'];
