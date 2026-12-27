import { version } from '../../package.json';
// It is made by the first step of the build: what runs inside Penpot is one piece of code.
import reader from '../../build/reader.js?raw';
import type { RawFile } from '../bridge/messages';
import { namespace } from '../format';
import { type File, readFile } from '../model/file';
import type { Extension } from './api';
import { commands } from './commands';
import { check, marks } from './data';
import { rules } from './rules';

/** What Blueprint adds to penpot-cli. */
export default {
  api: 1,
  name: 'blueprint',
  version,
  summary: 'What every layer means: texts, translations, clicks, screens, fields and more',
  data: { namespace, check, marks },
  read: async ({ page }) => readFile(await page<RawFile>(`${reader}\nreturn await reader.read();`)),
  rules,
  commands,
} satisfies Extension<File>;
