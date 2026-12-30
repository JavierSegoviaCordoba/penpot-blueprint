import { z } from 'zod';

/** A name that code can use, as `count` or `pickup_point`. */
export const Name = z.string().regex(/^[a-zA-Z][a-zA-Z0-9_]*$/);
const TokenName = z.string().min(1);

/** Some words inside a fixed text: they come from the app, look different, or both. */
export const Piece = z
  .strictObject({
    name: Name,
    /** What the design says there. */
    words: z.string().min(1),
    /** How many times the text says those words before, after the piece before it: none without it. */
    skips: z.int().min(1).optional(),
    /** The app puts it, as the number of `3 seats left`. */
    data: z.literal(true).optional(),
    /** That data is a number. The first one of a text chooses the form of its plural. */
    number: z.literal(true).optional(),
    /** The tokens of these words. Without one, they look as the rest of the text. */
    color: TokenName.optional(),
    weight: TokenName.optional(),
    typography: TokenName.optional(),
  })
  .refine((piece) => piece.data || !piece.number, {
    path: ['number'],
    error: 'Only what the app puts, with `data`, can be a number',
  });
export type Piece = z.infer<typeof Piece>;

export const FixedText = z.strictObject({
  kind: z.literal('fixed'),
  /** The string of the file that it says. Empty until somebody chooses it. */
  key: z.string(),
  /** It is one of several strings, and the app chooses which one, as the label of a status. */
  chosen: z.literal(true).optional(),
  /** In the order that they have in the text. */
  pieces: z.array(Piece).optional(),
});
export type FixedText = z.infer<typeof FixedText>;

/** The app puts the whole text, as a name or a price. */
export const DataText = z.strictObject({
  kind: z.literal('data'),
  name: z.string(),
  /** It is a number. Without it, it is a text, so `007` stays `007`. */
  number: z.literal(true).optional(),
});

export const TextData = z.discriminatedUnion('kind', [FixedText, DataText]);
export type TextData = z.infer<typeof TextData>;

/** How much room a text has, and what happens when it needs more. */
export const Room = z.discriminatedUnion('tooLong', [
  /** It takes all the lines that it needs. */
  z.strictObject({ tooLong: z.literal('wrap') }),
  z.strictObject({
    lines: z.int().min(1),
    tooLong: z.enum(['ellipsis', 'shrink', 'icon']),
    /** With `shrink`, the token of the smallest typography. Without it, the smallest one of all. */
    smallest: TokenName.optional(),
  }),
]);
export type Room = z.infer<typeof Room>;
