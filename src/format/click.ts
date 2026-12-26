import { z } from 'zod';

/** What a click does. `undecided` is a fault until somebody says it. */
export const Click = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('screen'), id: z.string(), name: z.string() }),
  z.strictObject({ kind: z.literal('action'), description: z.string() }),
  z.strictObject({ kind: z.literal('link'), url: z.string() }),
  z.strictObject({ kind: z.literal('undecided') }),
]);
export type Click = z.infer<typeof Click>;
