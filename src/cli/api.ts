/** What penpot-cli gives to its extensions, and what it takes from them. See its docs/extensions.md. */

/** An operation of penpot-cli, as they are in its docs/operations.md. */
export interface Operation {
  op: 'plugin-data';
  /** The layer. Without it, it is the file. */
  id?: string;
  namespace: string;
  key: string;
  value: string | null;
  /** What it had when it was read. With another thing now, nothing is written. */
  was?: string | null;
}

export interface Fault {
  layer?: { id: string; name: string; path: string; page: string };
  /** What it is about when it is not one layer. It goes in its id. */
  about?: string;
  problem: string;
  /** The only right answer. */
  autoFix?: { label: string; ops: Operation[] };
  /** A person chooses one. */
  proposals?: { label: string; ops: Operation[] }[];
}

export interface Rule<File> {
  id: string;
  summary: string;
  find(file: File): Fault[];
}

export interface Context<File> {
  options: Record<string, string | boolean | undefined>;
  dry: boolean;
  json: boolean;
  say(text: string): void;
  table(rows: unknown[][]): void;
  refuse(message: string, lines?: string[]): never;
  /** The id of a file by its name. */
  file(name: string): Promise<string>;
  /** The id of a layer by its name. */
  layer(file: string, name: string): Promise<string>;
  read(file: string): Promise<File>;
  /** All of them or none. It gives the exit code. */
  write(file: string, ops: Operation[]): Promise<number>;
}

export interface Command<File> {
  args: string;
  summary: string;
  options?: Record<string, [value: string, what: string]>;
  writes?: boolean;
  run(context: Context<File>, args: string[]): Promise<number>;
}

/** Where a value goes. */
export interface Datum {
  in: 'layer' | 'file' | 'page' | 'component';
  id?: string;
  key: string;
  value: string;
}

/** What a text says in a language: each run with the look of the letter of the design in that place. */
export type Said = { id: string } & ({ runs: { text: string; like: number }[] } | { left: string });

export interface Extension<File> {
  api: 1;
  name: string;
  version: string;
  summary: string;
  data: {
    namespace: string;
    /** Why a value is not right, or nothing. */
    check(datum: Datum): string | undefined;
    /** The keys that say that something changed. */
    marks(): Record<string, string>;
  };
  read(from: { file: string; page<T>(code: string): Promise<T> }): Promise<File>;
  /** For `picture --language`. */
  translations: {
    languages(file: File): string[];
    texts(file: File, language: string): Said[];
  };
  rules: Rule<File>[];
  commands: Record<string, Command<File>>;
}
