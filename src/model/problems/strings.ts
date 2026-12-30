import type { File } from '../file';
import { isWhole, sourceOf, usesOf } from '../file';
import { languageName } from '../languages';
import { formsOf, piecesIn } from '../pieces';
import { isComplete, mainForm } from '../plurals';
import { mergeKeys } from '../writes';
import type { Rule } from './problem';

const usersOf = (file: File, key: string) => usesOf(file, key).map((layer) => layer.id);

export const notTranslated: Rule = {
  id: 'not-translated',
  group: 'Not translated',
  find: (file) =>
    Object.entries(file.strings).flatMap(([key, words]) =>
      file.languages
        .filter((language) => !isComplete(language, words[language]))
        .map((language) => ({
          about: `${language} ${key}`,
          title: `“${mainForm(words[sourceOf(file)]) || key}”`,
          detail: `${languageName(language)} · ${key}`,
          layers: usersOf(file, key),
        })),
    ),
};

/** A translation has to have the same data and the same words with their own look. */
export const translationsWithoutPieces: Rule = {
  id: 'translation-loses-pieces',
  group: 'Translations that lose something',
  find: (file) =>
    Object.entries(file.strings).flatMap(([key, words]) => {
      const pieces = piecesIn(mainForm(words[sourceOf(file)]));
      return file.languages.slice(1).flatMap((language) => {
        if (!mainForm(words[language])) return [];
        const there = new Set(formsOf(words[language]).flatMap((form) => [...piecesIn(form)]));
        const missing = [...pieces].filter((name) => !there.has(name));
        const unknown = [...there].filter((name) => !pieces.has(name));
        if (!missing.length && !unknown.length) return [];
        const what = [
          missing.length && `without ${missing.join(', ')}`,
          unknown.length && `with an unknown ${unknown.join(', ')}`,
        ];
        return {
          about: `${language} ${key}`,
          title: `“${mainForm(words[language])}”`,
          detail: `${languageName(language)} · ${key}: ${what.filter(Boolean).join(' and ')}`,
          layers: usersOf(file, key),
        };
      });
    }),
};

/** The keys that say the same, together. */
export function repeatedKeys(file: File): string[][] {
  const same = new Map<string, string[]>();
  for (const [key, words] of Object.entries(file.strings)) {
    const says = JSON.stringify(words[sourceOf(file)] ?? '');
    if (says !== '""') same.set(says, [...(same.get(says) ?? []), key]);
  }
  return [...same.values()].filter((keys) => keys.length > 1);
}

export const sameTextTwice: Rule = {
  id: 'same-text-twice',
  group: 'The same text with several keys',
  find: (file) =>
    repeatedKeys(file).map((keys) => ({
      about: keys[0],
      title: `“${mainForm(file.strings[keys[0]][sourceOf(file)])}”`,
      detail: keys.join(', '),
      layers: keys.flatMap((key) => usersOf(file, key)),
      proposals: (isWhole(file) ? keys : []).map((keep) => ({
        label: `Keep ${keep}`,
        writes: mergeKeys(
          file,
          keep,
          keys.filter((key) => key !== keep),
        ),
      })),
    })),
};
