import { z } from 'zod';

/**
 * The systems whose own component takes the place of the drawing: Material on Android, and the one of
 * Apple on iOS. Everywhere else, and in the systems that are not here, the drawing is used.
 */
export const Native = z.array(z.enum(['material', 'apple'])).min(1);

export const Calendar = z.strictObject({ view: z.enum(['month', 'week', 'months', 'year']) });

/** Code draws it, as a map or a QR code. */
export const Custom = z.strictObject({ name: z.string() });

/**
 * Room that the app leaves free: for a bar of the system, or for one of the app that stays over what
 * scrolls (`pinned`), whose height is the one that it really has.
 */
export const SystemBar = z.enum(['status', 'navigation', 'pinned']);

/** What the screens under construction show in the place of what is not made. There is only one. */
export const Notice = z.literal('underConstruction');

/** The variant that is the same component drawn for less room, as `size = compact`. */
export const Responsive = z.strictObject({ variant: z.string() });

/** What the variants of a component mean. Without a part, nobody has said it. */
export const Variants = z.strictObject({
  /** The variant that draws it when it is chosen, as `checked = yes`. */
  selected: z.string().min(1).optional(),
  /** The variant that draws it when it can't be used, as `state = disabled`. */
  disabled: z.string().min(1).optional(),
  /** The properties whose value the app can change in the copies. The others stay as in the design. */
  chosenByApp: z.array(z.string().min(1)).min(1).optional(),
});
export type Variants = z.infer<typeof Variants>;
