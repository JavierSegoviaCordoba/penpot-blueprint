import { isWhole } from '../file';
import { isKey, keyFrom } from '../keys';
import { renameKey } from '../writes';
import { aboutLayer, dataOf, type Rule, sayersOf } from './problem';

/** The key is a name in the code of the app. */
export const keysThatCodeCannotUse: Rule = {
  id: 'key-is-not-a-name',
  group: 'Keys that the code cannot use',
  find: (file) => {
    const layers = Map.groupBy(sayersOf(file, 'text'), (layer) => {
      const { text } = dataOf(file, layer);
      return text?.kind === 'fixed' ? text.key : '';
    });
    return [...layers].flatMap(([key, [first, ...more]]) => {
      if (!key || isKey(key)) return [];
      const better = keyFrom(key);
      const canRename = isWhole(file) && file.strings[key] && better && !file.strings[better];
      return {
        ...aboutLayer(file, first),
        about: key,
        detail: `${key}: only small letters and numbers, with dots or underscores between them`,
        layers: [first, ...more].map(({ id }) => id),
        proposals: canRename
          ? [{ label: `Rename it ${better}`, writes: renameKey(file, key, better) }]
          : [],
      };
    });
  },
};
