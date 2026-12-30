import type { Write } from '../../bridge/messages';
import type { File } from '../file';
import { undecidedBoards } from './boards';
import { clicksToDraw, clicksToNowhere, clicksWithOldName, undecidedClicks } from './clicks';
import { differentVariants } from './differs';
import { halfSaidFields } from './fields';
import { severalStarts } from './keyboard';
import { misplacedParts } from './misplaced';
import { keysThatCodeCannotUse } from './names';
import { pluralsWithoutNumber } from './plurals';
import type { Problem, Rule } from './problem';
import { clickedDifferently, rolesOutOfComponents } from './roles';
import { amountsWithEllipsis, textsWithoutRoom } from './room';
import { unreadable } from './saved';
import { notTranslated, sameTextTwice, translationsWithoutPieces } from './strings';
import {
  lostStrings,
  textsThatSayAnother,
  textsWithLostPieces,
  textsWithoutKey,
  undecidedTexts,
} from './texts';
import { goneTokens } from './tokens';
import { unfitRooms } from './unfit';
import { goneVariants } from './variants';

export { lineOf } from './problem';
export type { Fix, Found, Problem, Rule } from './problem';

/** What is wrong first, and what is only not finished after it. */
export const rules: Rule[] = [
  unreadable,
  undecidedBoards,
  clicksToNowhere,
  clicksWithOldName,
  lostStrings,
  textsThatSayAnother,
  textsWithLostPieces,
  translationsWithoutPieces,
  goneVariants,
  goneTokens,
  differentVariants,
  clickedDifferently,
  misplacedParts,
  halfSaidFields,
  rolesOutOfComponents,
  unfitRooms,
  keysThatCodeCannotUse,
  pluralsWithoutNumber,
  severalStarts,
  amountsWithEllipsis,
  textsWithoutRoom,
  undecidedClicks,
  clicksToDraw,
  undecidedTexts,
  textsWithoutKey,
  notTranslated,
  sameTextTwice,
];

export const problemsOf = (file: File): Problem[] =>
  rules.flatMap(({ id: rule, group, find }) =>
    find(file).map((found) => ({
      ...found,
      id: [rule, found.layers[0], found.about].filter(Boolean).join(' '),
      rule,
      group,
    })),
  );

/** All that has only one right answer, as one change. Several problems can have the same answer. */
export function autoFixesOf(problems: Problem[]): Write[] {
  const writes = problems.flatMap(({ autoFix }) => autoFix?.writes ?? []);
  return [...new Map(writes.map((write) => [`${write.target} ${write.key}`, write])).values()];
}
