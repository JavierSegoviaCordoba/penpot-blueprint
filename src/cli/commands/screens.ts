import { fileKeys, screenIdOf } from '../../format';
import { screenOf } from '../../model/screens';
import type { Write } from '../../bridge/messages';
import { opsOf } from '../data';
import type { BlueprintCommand } from './command';

export const screens: BlueprintCommand = {
  args: '<library> <file...>',
  summary: 'lists in the library the screens of those files, so that the others can go to them',
  writes: true,
  async run(c, [library, ...files]) {
    if (!files.length) return c.refuse('say the files whose screens are listed');
    const id = await c.file(library);
    const { data } = (await c.read(id)).raw;
    const entries = new Map<string, string>();
    const read = new Set<string>();
    for (const name of files) {
      const file = await c.read(await c.file(name));
      read.add(file.raw.id);
      for (const board of file.boards) {
        const layer = file.layers.get(board.id);
        if (!layer) continue;
        const entry = {
          name: screenOf(file, layer).name,
          file: file.raw.id,
          fileName: file.raw.name,
          page: board.page,
        };
        entries.set(fileKeys.screen(board.id), JSON.stringify(entry));
      }
    }
    // What was listed of those files and they do not have any more goes away.
    for (const [key, text] of Object.entries(data)) {
      if (screenIdOf(key) && !entries.has(key) && read.has(fileOf(text))) entries.set(key, '');
    }
    const writes: Write[] = [...entries]
      .filter(([key, value]) => (data[key] ?? '') !== value)
      .map(([key, value]) => ({
        target: 'file',
        key,
        value: value || null,
        was: data[key] || null,
      }));
    return c.write(id, opsOf(writes));
  },
};

function fileOf(text: string): string {
  try {
    return String((JSON.parse(text) as { file?: unknown }).file);
  } catch {
    return '';
  }
}
