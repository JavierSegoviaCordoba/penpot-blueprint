import { z } from 'zod';

/** A program that writes in the file, and when it did it last, in milliseconds. */
export const Program = z.strictObject({ name: z.string(), at: z.number() });
export type Program = z.infer<typeof Program>;
