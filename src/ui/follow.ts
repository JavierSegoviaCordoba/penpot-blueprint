import type { RawFile, RawHeader, RawLayer, RawPage, Result, ToWindow } from '../bridge/messages';

/** What the window knows of the file. */
export interface Known {
  header?: RawHeader;
  /** The pages that have been read. */
  pages: Record<string, RawPage>;
  /** The layers that came by themselves, before their page. */
  loose: Pick<RawPage, 'layers' | 'origins'>;
  /** Why something could not be read, by the id of its page. Empty is the whole file. */
  unread: Record<string, string>;
  selected: string[];
  /** The last thing that could not be saved, until the person closes it or something is saved. */
  notSaved?: Exclude<Result, { result: 'done' }>;
  theme: string;
}
export const nothingYet: Known = {
  pages: {},
  loose: { layers: [], origins: [] },
  unread: {},
  selected: [],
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
      const next = { header: message.file, pages: Object.fromEntries(still), unread: {}, theme };
      return { ...known, ...next };
    }
    case 'page': {
      const { page } = message;
      const read = new Set(page.layers.map((layer) => layer.id));
      const layers = loose.layers.filter((layer) => !read.has(layer.id));
      const { [page.id]: _, ...unread } = known.unread;
      const next = { pages: { ...pages, [page.id]: page }, loose: { ...loose, layers } };
      return { ...known, ...next, unread };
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
    case 'unread':
      return { ...known, unread: { ...known.unread, [message.page ?? '']: message.why } };
    case 'written':
      return { ...known, notSaved: message.result === 'done' ? undefined : message };
    case 'dismiss':
      return { ...known, notSaved: undefined };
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
export function assemble({ header, pages, loose, unread }: Known): RawFile | undefined {
  if (!header) return;
  const read = header.pages.flatMap((id) => pages[id] ?? []);
  return {
    ...header,
    layers: [...read.flatMap((page) => page.layers), ...loose.layers],
    origins: [...loose.origins, ...read.flatMap((page) => page.origins)],
    boards: read.flatMap((page) => page.boards).sort((a, b) => a.name.localeCompare(b.name)),
    unread: header.pages.filter((id) => !pages[id] || unread[id]).length,
  };
}
