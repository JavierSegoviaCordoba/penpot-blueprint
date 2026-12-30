import type { ToWindow } from '../bridge/messages';
import { revision } from './data';
import { placeOf, readLayer } from './layer';
import { Origins } from './origins';
import { readHeader, readPage, restsForThePerson } from './scan';
import { findShape } from './shapes';

/** Keeps the window with what the file has, page by page, the one in sight first. */
export class Reader {
  /** The pages that have to be read, or read again. */
  private readonly pending = new Set<string>();
  private reading = false;
  /** Something was written while a page was read: what was read is not true any more. */
  private isOld = false;

  constructor(private readonly send: (message: ToWindow) => void) {}

  readFile() {
    revision.isNew();
    const file = readHeader();
    if (!file) return;
    this.send({ type: 'file', file, theme: penpot.theme });
    for (const page of file.pages) this.pending.add(page);
    void this.readPending();
  }

  /** The person has been in this page, so any of its layers can be another one. */
  visited() {
    if (penpot.currentPage) this.pending.add(penpot.currentPage.id);
  }

  readVisited() {
    this.visited();
    void this.readPending();
  }

  /** Some layers at once, without waiting for their page. */
  readLayers(ids: string[]) {
    const shapes = ids.map(findShape).filter((shape) => shape !== null);
    if (!shapes.length) return;
    const origins = new Origins();
    const layers = shapes.map((shape) => readLayer(shape, placeOf(shape), origins));
    this.send({ type: 'layers', layers, origins: origins.all() });
  }

  written() {
    this.isOld = true;
  }

  private async readPending() {
    if (this.reading) return;
    this.reading = true;
    try {
      for (let id = this.next(); id; id = this.next()) {
        this.pending.delete(id);
        await this.read(id);
      }
    } finally {
      this.reading = false;
    }
  }

  /** A page that cannot be read is told, and the others are read. */
  private async read(id: string) {
    try {
      const page = penpot.currentFile?.pages.find((one) => one.id === id);
      if (!page) return;
      this.isOld = false;
      const read = await readPage(page, restsForThePerson());
      if (this.isOld) this.pending.add(id);
      else this.send({ type: 'page', page: read });
    } catch (error) {
      this.send({ type: 'unread', page: id, why: String(error) });
    }
  }

  private next(): string | undefined {
    const here = penpot.currentPage?.id;
    return here && this.pending.has(here) ? here : [...this.pending][0];
  }
}
