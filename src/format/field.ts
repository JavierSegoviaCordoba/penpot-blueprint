import { z } from 'zod';

export const fieldTypes = [
  'text',
  'lines',
  'email',
  'password',
  'number',
  'amount',
  'phone',
  'date',
  'search',
  'code',
] as const;

/** Something that a person writes in. */
export const FieldData = z.strictObject({
  type: z.enum(fieldTypes),
  /** The layer that says what is wrong. */
  error: z.string().optional(),
  /** The variant that draws it while it is written in, as `state = focused`. */
  focusedVariant: z.string().optional(),
  /** The variant that draws it when what it has is wrong. */
  errorVariant: z.string().optional(),
  /** All of its text is selected on entering, so that writing replaces it. */
  selectAll: z.literal(true).optional(),
});
export type FieldData = z.infer<typeof FieldData>;

export const Keyboard = z.strictObject({
  /** It has the focus when its screen opens. */
  startsHere: z.literal(true).optional(),
  enter: z.enum(['next', 'submit']).optional(),
  /** The arrows change its number one by one. */
  arrowsStep: z.literal(true).optional(),
  /** Tab does not stop here. */
  tabSkips: z.literal(true).optional(),
});
export type Keyboard = z.infer<typeof Keyboard>;
