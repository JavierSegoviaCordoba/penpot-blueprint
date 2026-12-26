import type { File } from '../file';
import { clicksToNowhere, undecidedClicks } from './clicks';
import { severalStarts } from './keyboard';
import type { Problem, Rule } from './problem';
import { unreadable } from './saved';
import { notTranslated, sameTextTwice, translationsWithoutPieces } from './strings';
import {
  lostStrings,
  textsThatSayAnother,
  textsWithLostPieces,
  textsWithoutKey,
  undecidedTexts,
} from './texts';

export type { Fix, Problem } from './problem';

/** What is wrong first, and what is only not finished after it. */
const rules: Rule[] = [
  unreadable,
  clicksToNowhere,
  lostStrings,
  textsThatSayAnother,
  textsWithLostPieces,
  translationsWithoutPieces,
  severalStarts,
  undecidedClicks,
  undecidedTexts,
  textsWithoutKey,
  notTranslated,
  sameTextTwice,
];

export const problemsOf = (file: File): Problem[] => rules.flatMap((rule) => rule(file));
