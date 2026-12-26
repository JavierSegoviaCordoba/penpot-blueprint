import { z } from 'zod';

/**
 * The systems whose own component takes the place of the drawing: Material on Android, and the one of
 * Apple on iOS. Everywhere else, and in the systems that are not here, the drawing is used.
 */
export const Native = z.array(z.enum(['material', 'apple'])).min(1);

export const Calendar = z.strictObject({ view: z.enum(['month', 'week', 'months', 'year']) });

/** Code draws it, as a map or a QR code. */
export const Custom = z.strictObject({ name: z.string() });

/** The bar of the system that it stands for: the app leaves that room free. */
export const SystemBar = z.enum(['status', 'navigation']);

/** The variant that is the same component drawn for less room, as `size = compact`. */
export const Responsive = z.strictObject({ variant: z.string() });
