/** What the plugin reads from Penpot, and what the window asks of it. Nothing here is interpreted. */

/** The saved data of something, key by key, as it is in the file. */
export type Raw = Record<string, string>;

/** What a click does in the prototype of Penpot. */
export type RawLink =
  { to: 'board'; id: string; name: string } | { to: 'web'; url: string } | { to: 'back' };

/** The box of a text: if its words make it wider, higher or nothing, and the lines that it has. */
export interface RawBox {
  grows: 'width' | 'height' | 'no';
  /** Null if its words have several sizes, or none is known. */
  lines: number | null;
}

export interface RawLayer {
  id: string;
  name: string;
  kind: 'text' | 'board' | 'other';
  /** It has a picture inside, as its fill or as an image. */
  picture: boolean;
  words: string;
  /** Only of a text. */
  box?: RawBox;
  children: number;
  /** The names of the layers that it is in, the board first. */
  path: string[];
  /** The board of the page that it is in, unless it is a component. */
  screen: string | null;
  /** The component that it is part of. */
  component: string;
  /** It is not seen, or it is inside something that is not. */
  hidden: boolean;
  /** It is the whole component, and not a layer inside it. */
  root: boolean;
  /** The variants of its component, as `size = compact`. */
  variants: string[];
  /** The board that has it with the other variants of its component. Empty without them. */
  set: string;
  link: RawLink | null;
  /** The layers that it follows as a copy, the nearest first. They can be of a library. */
  origins: string[];
  /** It follows one, and it is not known which. */
  lost?: true;
  data: Raw;
}

/** A layer of a library that some copy of the file follows. */
export type RawOrigin = Pick<RawLayer, 'id' | 'name' | 'words' | 'origins' | 'data'>;

export interface Board {
  id: string;
  name: string;
  page: string;
  width: number;
}

export interface Token {
  name: string;
  type: 'color' | 'typography' | 'fontWeights' | 'number';
  value: string;
}

export interface RawLibrary {
  id: string;
  name: string;
  data: Raw;
}

/** What is read at once, however big the file is. */
export interface RawHeader {
  id: string;
  name: string;
  data: Raw;
  libraries: RawLibrary[];
  tokens: Token[];
  /** The ids of its pages, which come one by one after it. */
  pages: string[];
}

export interface RawPage {
  id: string;
  layers: RawLayer[];
  /** The layers that its copies follow, of this file or of a library. */
  origins: RawOrigin[];
  boards: Board[];
}

export interface RawFile extends RawHeader {
  layers: RawLayer[];
  origins: RawOrigin[];
  boards: Board[];
  /** How many of its pages are not read yet: what they say is not known. */
  unread: number;
}

/** One key that changes. `was` is what the window saw: if it is another thing now, nothing is written. */
export interface Write {
  /** The id of a layer, or `file`. */
  target: string;
  key: string;
  value: string | null;
  was: string | null;
}

/** The words of a text that have their own tokens, painted in Penpot. */
export interface Paint {
  layer: string;
  words: string;
  ranges: { start: number; end: number; color?: string; weight?: string; typography?: string }[];
}

/** A board as HTML and CSS, made by Penpot, for a view of it that is not in the file. */
export interface Drawing {
  /** The board, and its size. */
  id: string;
  name: string;
  width: number;
  height: number;
  html: string;
  css: string;
  /** The `@font-face` of its texts. */
  fonts: string;
  /** Where the box of each layer begins, in its page. */
  places: Record<string, [x: number, y: number]>;
  /** The boxes that are one vector in that HTML, by their id. */
  opened: Record<string, OpenedBox>;
  /** What its texts say in the design, by their id. */
  words: Record<string, string>;
  /** The texts inside of the layer that was asked. */
  seen: string[];
}
export interface OpenedBox {
  /** The HTML of each layer inside. */
  children: string[];
  style: Record<string, string>;
}

/** What happened with some writes. With `changed` and `failed` nothing was written. */
export type Result =
  | { result: 'done' }
  /** Somebody else changed it first. */
  | { result: 'changed' }
  | { result: 'failed'; why: string };

export type ToPlugin =
  | { type: 'ready' }
  /** The person was in the design and comes back. */
  | { type: 'back' }
  /** `id` is another one each time, and comes back in the answer. */
  | { type: 'write'; id: number; writes: Write[] }
  /** Reads again the pages that could not be read. */
  | { type: 'retry' }
  | { type: 'paint'; texts: Paint[] }
  | { type: 'go'; id: string }
  | { type: 'picture'; id: string }
  /** The board of that layer, to see it in another language. */
  | { type: 'draw'; id: string }
  | { type: 'size'; large: boolean };

export type ToWindow =
  | { type: 'file'; file: RawHeader; theme: string }
  | { type: 'page'; page: RawPage }
  | { type: 'layers'; layers: RawLayer[]; origins: RawOrigin[] }
  | { type: 'data'; data: Raw }
  | { type: 'tokens'; tokens: Token[] }
  | { type: 'selected'; ids: string[] }
  | { type: 'theme'; theme: string }
  /** The answer of each `write`, after what the file has now. */
  | ({ type: 'written'; id: number } & Result)
  /** A page, or the whole file without `page`, could not be read. */
  | { type: 'unread'; page?: string; why: string }
  | { type: 'picture'; id: string; bytes: number[] }
  /** `of` is the layer that was asked. Without a drawing, `why` says what Penpot said. */
  | { type: 'drawing'; of: string; drawing?: Drawing; why?: string }
  /** The design is another one, and it is saved. */
  | { type: 'saved' };
