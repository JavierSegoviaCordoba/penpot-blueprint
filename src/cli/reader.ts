import type { RawFile } from '../bridge/messages';
import { readHeader, readPage } from '../plugin/scan';

/** Runs inside Penpot, as the plugin does, and gives the whole file at once. */
export async function read(): Promise<RawFile> {
  const header = readHeader();
  if (!header) throw new Error('There is no file');
  const pages = [];
  for (const page of penpot.currentFile!.pages) pages.push(await readPage(page));
  return {
    ...header,
    layers: pages.flatMap((page) => page.layers),
    origins: pages.flatMap((page) => page.origins),
    boards: pages.flatMap((page) => page.boards).sort((a, b) => a.name.localeCompare(b.name)),
    unread: 0,
  };
}
