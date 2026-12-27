import { z } from 'zod';

/** What is clicked, for who cannot see it. Without it, it is a button. */
export const roles = ['button', 'tab', 'checkbox', 'radio', 'switch'] as const;
export type Role = (typeof roles)[number];

/** These keep an answer where they are, so a click on them does not need to say more. */
export const isChoice = (role: Role | undefined) =>
  role === 'checkbox' || role === 'radio' || role === 'switch';

const as = z.enum(roles).optional();

/** What a click does. `undecided` is a fault until somebody says it. */
export const Click = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('screen'),
    id: z.string(),
    name: z.string(),
    /** The file of the screen, if it is another one. */
    file: z.string().optional(),
    as,
  }),
  z.strictObject({ kind: z.literal('action'), description: z.string(), as }),
  z.strictObject({ kind: z.literal('link'), url: z.string(), as }),
  z.strictObject({ kind: z.literal('undecided'), as }),
]);
export type Click = z.infer<typeof Click>;
