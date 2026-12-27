/** Where everything is inside a Penpot file: the shared plugin data with this namespace. */
export const namespace = 'penpot-blueprint';

/** The keys of the file. Each string has its own, so two people can change different ones at once. */
export const fileKeys = {
  version: 'version',
  languages: 'languages',
  /** Another value after each write, so whoever has the file open knows that it has to read it again. */
  revision: 'revision',
  /** The program that wrote last, so the window can say that it is not alone. */
  program: 'program',
  string: (key: string) => `string:${key}`,
  /** A screen of any file, by the id of its board. It is written in the library. */
  screen: (id: string) => `screen:${id}`,
};
export const stringKeyOf = (key: string) =>
  key.startsWith('string:') ? key.slice('string:'.length) : undefined;
export const screenIdOf = (key: string) =>
  key.startsWith('screen:') ? key.slice('screen:'.length) : undefined;
