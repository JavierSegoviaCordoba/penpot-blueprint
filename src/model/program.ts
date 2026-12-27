import type { Raw } from '../bridge/messages';
import { decode, fileKeys, Program } from '../format';

/** A program writes many times in a row, with some seconds between them. */
const connectedFor = 60_000;

/** The program that is writing in the file, and for how long it still counts as connected. */
export function programOf(data: Raw, now: number): { name: string; left: number } | undefined {
  const text = data[fileKeys.program];
  if (!text) return;
  const read = decode(Program, text);
  if (!('value' in read)) return;
  const { name, at } = read.value;
  // The clock of the other computer can be ahead.
  const left = Math.min(at, now) + connectedFor - now;
  return left > 0 ? { name, left } : undefined;
}
