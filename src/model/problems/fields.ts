import type { FieldData } from '../../format';
import { aboutLayer, dataOf, type Rule, sayersOf } from './problem';

/** Something is said of a field, and what goes with it is not. */
export const halfSaidFields: Rule = {
  id: 'field-half-said',
  group: 'Fields that say only a part',
  find: (file) =>
    sayersOf(file, 'field').flatMap((layer) =>
      missingIn(dataOf(file, layer).field!).map(([about, detail]) => ({
        ...aboutLayer(file, layer),
        about,
        detail,
      })),
    ),
};

function missingIn({
  error,
  errorVariant,
  focusedVariant,
  duration,
}: FieldData): [string, string][] {
  const missing: [string, string][] = [];
  if (error && !errorVariant) {
    missing.push(['errorVariant', `${error} says what is wrong: which variant draws it?`]);
  }
  if (errorVariant && !error) {
    missing.push(['error', `${errorVariant} draws an error: which layer says what is wrong?`]);
  }
  if (duration && !focusedVariant) {
    missing.push([
      'focusedVariant',
      `${duration} is the time of a change: which variant draws it while writing?`,
    ]);
  }
  return missing;
}
