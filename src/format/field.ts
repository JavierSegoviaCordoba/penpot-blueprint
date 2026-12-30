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
  /** One of a list is chosen: nothing is written in it, and all of it opens the list. */
  'choice',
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
  /** The number token with the milliseconds that the change to one of those variants takes. */
  duration: z.string().min(1).optional(),
  /** All of its text is selected on entering, so that writing replaces it. */
  selectAll: z.literal(true).optional(),
});
export type FieldData = z.infer<typeof FieldData>;

export const keyNames = [
  'arrowUp',
  'arrowDown',
  'arrowLeft',
  'arrowRight',
  'enter',
  'escape',
  'tab',
  'shiftTab',
] as const;
export type KeyName = (typeof keyNames)[number];

/** What a key does: a number more or less, another field, the button, or closing what is open. */
export const keyActions = [
  'increment',
  'decrement',
  'next',
  'previous',
  'submit',
  'dismiss',
] as const;
export type KeyAction = (typeof keyActions)[number];

export const Keyboard = z.strictObject({
  /** It has the focus when its screen opens. */
  startsHere: z.literal(true).optional(),
  enter: z.enum(['next', 'submit']).optional(),
  /** The arrows change its number one by one. */
  arrowsStep: z.literal(true).optional(),
  /** What other keys do while it is written in, as `{ "escape": "dismiss" }`. */
  keys: z.partialRecord(z.enum(keyNames), z.enum(keyActions)).optional(),
  /** Tab does not stop here. */
  tabSkips: z.literal(true).optional(),
});
export type Keyboard = z.infer<typeof Keyboard>;
