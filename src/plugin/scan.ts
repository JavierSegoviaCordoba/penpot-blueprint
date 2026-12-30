import type { Page, Shape } from '@penpot/plugin-types';
import type { RawHeader, RawPage } from '../bridge/messages';
import { rawOf } from './data';
import { isScreen, type Place, readLayer } from './layer';
import { Origins } from './origins';
import { childrenOf } from './shapes';
import { tokensOf } from './tokens';

/** Lets something else run, if it is time for it. */
export type Rest = () => Promise<void> | undefined;

const workFor = 8;
const restFor = 8;

/** For the window of Penpot, that a person uses meanwhile. */
export function restsForThePerson(): Rest {
  let since = Date.now();
  return () => {
    if (Date.now() - since <= workFor) return;
    return new Promise((resolve) =>
      setTimeout(() => {
        since = Date.now();
        resolve();
      }, restFor),
    );
  };
}

export function readHeader(): RawHeader | undefined {
  const file = penpot.currentFile;
  if (!file) return;
  const libraries = penpot.library.connected.filter((library) => library.id !== file.id);
  return {
    id: file.id,
    name: file.name,
    data: rawOf(file),
    libraries: libraries.map((library) => ({
      id: library.id,
      name: library.name,
      data: rawOf(library),
    })),
    tokens: tokensOf(),
    pages: file.pages.map((page) => page.id),
  };
}

/** Reads a page, little by little if it has a `rest`. Nobody waits for a window in penpot-cli. */
export async function readPage(page: Page, rest?: Rest): Promise<RawPage> {
  const read: RawPage = { id: page.id, layers: [], origins: [], boards: [] };
  const origins = new Origins();

  const visit = async (shape: Shape, place: Place): Promise<void> => {
    const resting = rest?.();
    if (resting) await resting;
    const layer = readLayer(shape, place, origins);
    read.layers.push(layer);
    const inside: Place = {
      path: [...place.path, shape.name],
      screen: place.screen,
      component: layer.component,
      hidden: layer.hidden,
    };
    for (const child of childrenOf(shape)) await visit(child, inside);
  };

  for (const shape of childrenOf(page.root)) {
    const screen = isScreen(shape) ? shape.id : null;
    if (screen) {
      read.boards.push({ id: screen, name: shape.name, page: page.name, width: shape.width });
    }
    await visit(shape, { path: [], screen, component: '', hidden: false });
  }
  read.origins = origins.all();
  return read;
}
