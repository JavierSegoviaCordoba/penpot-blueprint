/** What the plugin reads from Penpot, and what the window asks of it. Nothing here is interpreted. */

/** The saved data of something, key by key, as it is in the file. */
export type Raw = Record<string, string>;

export interface RawLayer {
  id: string;
  name: string;
  kind: 'text' | 'board' | 'other';
  /** It has a picture inside, as its fill or as an image. */
  picture: boolean;
  words: string;
  children: number;
  /** The names of the layers that it is in, the board first. */
  path: string[];
  /** The board of the page that it is in, unless it is a component. */
  screen: string | null;
  /** The component that it is part of. */
  component: string;
  /** It is the whole component, and not a layer inside it. */
  root: boolean;
  /** The variants of its component, as `size = compact`. */
  variants: string[];
  /** The layers that it follows as a copy, the nearest first. They can be of a library. */
  origins: string[];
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
  type: 'color' | 'typography' | 'fontWeights';
  value: string;
}

export interface RawLibrary {
  id: string;
  name: string;
  data: Raw;
}

export interface RawFile {
  id: string;
  name: string;
  data: Raw;
  layers: RawLayer[];
  origins: RawOrigin[];
  boards: Board[];
  libraries: RawLibrary[];
  tokens: Token[];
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

export type ToPlugin =
  | { type: 'ready' }
  | { type: 'read' }
  | { type: 'write'; writes: Write[] }
  | { type: 'paint'; texts: Paint[] }
  | { type: 'go'; id: string }
  | { type: 'picture'; id: string };

export type ToWindow =
  | { type: 'file'; file: RawFile; selected: string[]; theme: string }
  | { type: 'layers'; layers: RawLayer[] }
  | { type: 'data'; data: Raw }
  | { type: 'selected'; ids: string[] }
  | { type: 'theme'; theme: string }
  | { type: 'conflict'; writes: Write[] }
  | { type: 'picture'; id: string; bytes: number[] };
