import type { Shape } from '@penpot/plugin-types';
import type { Board, RawFile, RawLayer, RawOrigin, Token } from '../bridge/messages';
import { rawOf } from './data';
import { isScreen, originsOf, type Place, readLayer, readOrigin } from './layer';
import { childrenOf } from './shapes';

const pause = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/** Reads the whole file, with stops, so that Penpot can be used meanwhile. */
export async function scan(): Promise<RawFile | undefined> {
  const file = penpot.currentFile;
  if (!file) return;
  const layers: RawLayer[] = [];
  const boards: Board[] = [];
  const origins = new Map<string, RawOrigin>();
  let since = Date.now();

  const visit = async (shape: Shape, place: Place): Promise<void> => {
    if (Date.now() - since > 12) {
      await pause();
      since = Date.now();
    }
    const layer = readLayer(shape, place);
    layers.push(layer);
    if (layer.origins.some((id) => !origins.has(id))) {
      for (const origin of originsOf(shape)) origins.set(origin.id, readOrigin(origin));
    }
    const inside = { path: [...place.path, shape.name], screen: place.screen };
    for (const child of childrenOf(shape)) await visit(child, inside);
  };

  for (const page of file.pages) {
    for (const shape of childrenOf(page.root)) {
      const screen = isScreen(shape);
      if (screen) {
        const { id, name, width } = shape;
        boards.push({ id, name, page: page.name, width });
      }
      await visit(shape, { path: [], screen: screen ? shape.id : null });
    }
  }
  const here = new Set(layers.map((layer) => layer.id));
  return {
    id: file.id,
    name: file.name,
    data: rawOf(file),
    layers,
    origins: [...origins.values()].filter((origin) => !here.has(origin.id)),
    boards: boards.sort((a, b) => a.name.localeCompare(b.name)),
    libraries: librariesOf(file.id),
    tokens: tokensOf(),
  };
}

const librariesOf = (file: string) =>
  penpot.library.connected
    .filter((library) => library.id !== file)
    .map((library) => ({ id: library.id, name: library.name, data: rawOf(library) }));

const types = ['color', 'typography', 'fontWeights'] as const;

/** The tokens that some words can have, with their value in the themes that are on. */
export function tokensOf(): Token[] {
  const tokens = new Map<string, Token>();
  for (const set of penpot.library.local.tokens.sets) {
    if (!set.active) continue;
    for (const token of set.tokens) {
      const type = types.find((name) => name === token.type);
      if (type) tokens.set(token.name, { name: token.name, type, value: valueOf(token) });
    }
  }
  return [...tokens.values()].sort((a, b) => a.name.localeCompare(b.name));
}

const valueOf = (token: { resolvedValueString: string | undefined; value: unknown }) =>
  token.resolvedValueString ??
  (typeof token.value === 'string' ? token.value : JSON.stringify(token.value));
