import type { File } from '../file';
import { sourceOf, usesOf } from '../file';
import { languageName } from '../languages';
import { formsOf, piecesIn } from '../pieces';
import { isComplete, mainForm } from '../plurals';
import { mergeKeys } from '../writes';
import type { Rule } from './problem';

const usersOf = (file: File, key: string) => usesOf(file, key).map((layer) => layer.id);

export const notTranslated: Rule = (file) =>
  Object.entries(file.strings).flatMap(([key, words]) =>
    file.languages
      .filter((language) => !isComplete(language, words[language]))
      .map((language) => ({
        id: `not translated ${language} ${key}`,
        group: 'Not translated',
        title: `“${mainForm(words[sourceOf(file)]) || key}”`,
        detail: `${languageName(language)} · ${key}`,
        layers: usersOf(file, key),
        fixes: [],
      })),
  );

/** A translation has to have the same data and the same words with their own look. */
export const translationsWithoutPieces: Rule = (file) =>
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
        id: `pieces ${language} ${key}`,
        group: 'Translations that lose something',
        title: `“${mainForm(words[language])}”`,
        detail: `${languageName(language)} · ${key}: ${what.filter(Boolean).join(' and ')}`,
        layers: usersOf(file, key),
        fixes: [],
      };
    });
  });

/** The keys that say the same, together. */
export function repeatedKeys(file: File): string[][] {
  const same = new Map<string, string[]>();
  for (const [key, words] of Object.entries(file.strings)) {
    const says = JSON.stringify(words[sourceOf(file)] ?? '');
    if (says !== '""') same.set(says, [...(same.get(says) ?? []), key]);
  }
  return [...same.values()].filter((keys) => keys.length > 1);
}

export const sameTextTwice: Rule = (file) =>
  repeatedKeys(file).map((keys) => ({
    id: `twice ${keys[0]}`,
    group: 'The same text with several keys',
    title: `“${mainForm(file.strings[keys[0]][sourceOf(file)])}”`,
    detail: keys.join(', '),
    layers: keys.flatMap((key) => usersOf(file, key)),
    fixes: keys.map((keep) => ({
      label: `Keep ${keep}`,
      writes: mergeKeys(
        file,
        keep,
        keys.filter((key) => key !== keep),
      ),
    })),
  }));
