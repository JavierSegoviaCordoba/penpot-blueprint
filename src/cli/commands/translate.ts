import type { Words } from '../../format';
import { decode, Words as WordsSchema } from '../../format';
import { setWords } from '../../model/writes';
import { opsOf } from '../data';
import type { BlueprintCommand } from './command';

export const translate: BlueprintCommand = {
  args: '<file> <key> <language> <words>',
  summary: 'what a string says in a language; with a number, {"one": "…", "other": "…"}',
  writes: true,
  async run(c, [name, key, language, words]) {
    const id = await c.file(name);
    const file = await c.read(id);
    if (!file.strings[key]) return c.refuse(`there is no string "${key}" in the file`);
    if (!file.languages.includes(language)) {
      return c.refuse(`the file is not in "${language}": it is in ${file.languages.join(', ')}`);
    }
    return c.write(id, opsOf(setWords(file, key, language, wordsOf(words))));
  },
};

/** Only an object with its forms is JSON: any other thing is what it says. */
function wordsOf(text: string): Words {
  const read = decode(WordsSchema, text);
  return 'value' in read && typeof read.value === 'object' ? read.value : text;
}
