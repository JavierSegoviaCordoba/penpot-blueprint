import type { RawFile, RawHeader, RawLayer, RawPage, ToWindow } from '../bridge/messages';

/** What the window knows of the file. */
export interface Known {
  header?: RawHeader;
  /** The pages that have been read. */
  pages: Record<string, RawPage>;
  /** The layers that came by themselves, before their page. */
  loose: Pick<RawPage, 'layers' | 'origins'>;
  selected: string[];
  conflict: boolean;
  theme: string;
}
export const nothingYet: Known = {
  pages: {},
  loose: { layers: [], origins: [] },
  selected: [],
  conflict: false,
  theme: 'light',
};

/** What it knows after each message of the plugin. */
export function follow(known: Known, message: ToWindow | { type: 'dismiss' }): Known {
  const { header, pages, loose } = known;
  switch (message.type) {
    case 'file': {
      const { theme } = message;
      if (header?.id !== message.file.id) return { ...nothingYet, header: message.file, theme };
      const still = message.file.pages.filter((id) => pages[id]).map((id) => [id, pages[id]]);
      return { ...known, header: message.file, pages: Object.fromEntries(still), theme };
    }
    case 'page': {
      const { page } = message;
      const read = new Set(page.layers.map((layer) => layer.id));
      const layers = loose.layers.filter((layer) => !read.has(layer.id));
      return { ...known, pages: { ...pages, [page.id]: page }, loose: { ...loose, layers } };
    }
    case 'layers':
      return withLayers(known, message);
    case 'data':
      return header ? { ...known, header: { ...header, data: message.data } } : known;
    case 'tokens':
      return header ? { ...known, header: { ...header, tokens: message.tokens } } : known;
    case 'selected':
      return { ...known, selected: message.ids };
    case 'theme':
      return { ...known, theme: message.theme };
    case 'conflict':
      return { ...known, conflict: true };
    case 'dismiss':
      return { ...known, conflict: false };
    default:
      return known;
  }
}

/** Puts some layers in their page, or apart if it has not been read yet. Without changes, nothing moves. */
function withLayers(known: Known, { layers, origins }: Known['loose']): Known {
  const fresh = new Map(layers.map((layer) => [layer.id, layer]));
  const pages = { ...known.pages };
  let changed = false;
  for (const page of Object.values(known.pages)) {
    const now = page.layers.map((layer) => {
      const next = fresh.get(layer.id);
      fresh.delete(layer.id);
      return next && !isSame(next, layer) ? next : layer;
    });
    if (now.every((layer, index) => layer === page.layers[index])) continue;
    pages[page.id] = { ...page, layers: now };
    changed = true;
  }
  const others = known.loose.layers.filter((layer) => !fresh.has(layer.id));
  if (!changed && !fresh.size) return known;
  const loose = {
    layers: [...others, ...fresh.values()],
    origins: fresh.size ? [...known.loose.origins, ...origins] : known.loose.origins,
  };
  return { ...known, pages, loose };
}

const isSame = (a: RawLayer, b: RawLayer) => JSON.stringify(a) === JSON.stringify(b);

/** The file with everything that has been read of it. */
export function assemble({ header, pages, loose }: Known): RawFile | undefined {
  if (!header) return;
  const read = header.pages.flatMap((id) => pages[id] ?? []);
  return {
    ...header,
    layers: [...read.flatMap((page) => page.layers), ...loose.layers],
    origins: [...loose.origins, ...read.flatMap((page) => page.origins)],
    boards: read.flatMap((page) => page.boards).sort((a, b) => a.name.localeCompare(b.name)),
  };
}
