import { z } from 'zod';

/** What a board is for the app. */
export const ScreenData = z.strictObject({
  /** The name of the screen, the same one in its narrow and its wide board. */
  name: z.string(),
  /** The windows that this board is drawn for. */
  size: z.enum(['narrow', 'wide', 'both']),
  opens: z.enum(['page', 'dialog', 'sheet', 'panel', 'menu']),
  title: z.string().optional(),
  /** The state that it draws of that screen, as `Empty` or `Failed`. */
  state: z.string().optional(),
  /** Something outside the app opens it, as a link of an email. */
  outside: z.literal(true).optional(),
  /** The app draws only its navigation and a notice. */
  underConstruction: z.literal(true).optional(),
});
export type ScreenData = z.infer<typeof ScreenData>;

/** A screen of a file, as it is listed in its library so that the other files can go to it. */
export const ScreenEntry = z.strictObject({
  name: z.string(),
  file: z.string(),
  fileName: z.string(),
  page: z.string(),
});
export type ScreenEntry = z.infer<typeof ScreenEntry>;
