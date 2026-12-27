import { z } from 'zod';

/** What is clicked, for who cannot see it. Without it, it is a button. */
export const roles = ['button', 'tab', 'checkbox', 'radio', 'switch'] as const;
export type Role = (typeof roles)[number];

/** These keep an answer where they are, so a click on them does not need to say more. */
export const isChoice = (role: Role | undefined) =>
  role === 'checkbox' || role === 'radio' || role === 'switch';

const as = z.enum(roles).optional();

const ScreenOf = z.strictObject({
  id: z.string(),
  name: z.string(),
  /** The file of the screen, if it is another one. */
  file: z.string().optional(),
});
/** A screen of any file, as a click knows it. */
export type ScreenOf = z.infer<typeof ScreenOf>;

/** What a click does. `undecided` is a fault until somebody says it. */
export const Click = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('screen'), ...ScreenOf.shape, as }),
  z.strictObject({ kind: z.literal('action'), description: z.string(), as }),
  z.strictObject({ kind: z.literal('link'), url: z.string(), as }),
  /** It leaves the app to another place, as a help center, and can come `back` to a screen. */
  z.strictObject({
    kind: z.literal('outside'),
    name: z.string(),
    back: ScreenOf.optional(),
    as,
  }),
  /** It goes to a screen that nobody has drawn yet. */
  z.strictObject({ kind: z.literal('missing'), name: z.string().optional(), as }),
  z.strictObject({ kind: z.literal('undecided'), as }),
]);
export type Click = z.infer<typeof Click>;
