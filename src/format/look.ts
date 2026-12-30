import { z } from 'zod';

export const Effects = z.strictObject({
  /** It turns without end, as what says that something is loading. */
  spins: z.literal(true).optional(),
  /**
   * The light around a picture: the picture itself, blurred, or its main color. With `shadow`, in a
   * component, the shadow of all of it has the main color of its picture.
   */
  glow: z.enum(['reflection', 'color', 'shadow']).optional(),
  /** How it comes into the screen. */
  appears: z.enum(['fade', 'slide', 'grow']).optional(),
  /** What a picture does under the pointer: a light sweeps over it, or it comes closer. */
  hover: z
    .array(z.enum(['shine', 'zoom']))
    .nonempty()
    .optional(),
});
export type Effects = z.infer<typeof Effects>;

/** A picture of the design, or one that the app puts. */
export const Picture = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('fixed') }),
  z.strictObject({ kind: z.literal('data'), name: z.string() }),
]);
export type Picture = z.infer<typeof Picture>;

/** The app puts as many as it has. The ones of the design are samples. */
export const List = z.strictObject({ name: z.string() });
export const Scroll = z.enum(['vertical', 'horizontal']);

/** The part of its track that fills, as in a progress bar: the side that grows. */
export const Progress = z.enum(['width', 'height']);
