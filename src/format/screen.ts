import { z } from 'zod';

/** What a board is for the app. */
export const ScreenData = z.strictObject({
  /** The name of the screen, the same one in its narrow and its wide board. */
  name: z.string().trim().min(1),
  /** The windows that this board is drawn for. */
  size: z.enum(['narrow', 'wide', 'both']),
  opens: z.enum(['page', 'dialog', 'sheet', 'panel', 'drawer', 'menu']),
  title: z.string().optional(),
  /** The state that it draws of that screen, as `Empty` or `Failed`. */
  state: z.string().optional(),
  /** Something outside the app opens it: what it is, as `A link of an email`, or only `true`. */
  outside: z.union([z.literal(true), z.string().min(1)]).optional(),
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
