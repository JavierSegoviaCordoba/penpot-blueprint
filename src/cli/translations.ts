import type { File } from '../model/file';
import { sayIn, type Unsaid } from '../model/saying';
import type { Said } from './api';

const reasons: Record<Unsaid, string> = {
  'not-translated': 'without a translation',
  changed: 'its words changed after the translation',
  'without-key': 'without a key',
  undecided: 'nobody says if it is fixed or data',
  'key-is-gone': 'its key is gone',
  'unknown-piece': 'its translation has a piece that the text has not',
};

/** What the texts of the file say in a language, or why they stay as the design has them. */
export const textsIn = (file: File, language: string): Said[] =>
  sayIn(file, language).map((saying) =>
    'runs' in saying ? saying : { id: saying.id, left: reasons[saying.left] },
  );
