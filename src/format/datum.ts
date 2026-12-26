import { z } from 'zod';
import { isPart, type LayerData, type Part, partSchemas } from './layer';

/** Where everything is inside a Penpot file: the shared plugin data with this namespace. */
export const namespace = 'penpot-blueprint';

/** The keys of the file. Each string has its own, so two people can change different ones at once. */
export const fileKeys = {
  version: 'version',
  languages: 'languages',
  /** Another value after each write, so whoever has the file open knows that it has to read it again. */
  revision: 'revision',
  string: (key: string) => `string:${key}`,
};
export const stringKeyOf = (key: string) =>
  key.startsWith('string:') ? key.slice('string:'.length) : undefined;

/**
 * A part of a layer, as it is saved.
 *
 * Penpot copies the data of a layer to its copies. `of` is the layer that it was written for, so a
 * copy can tell what somebody said of it from what came with its component.
 */
const Datum = z.strictObject({ of: z.string(), value: z.unknown() });

export const encodePart = (layer: string, value: unknown) => JSON.stringify({ of: layer, value });

export interface Fault {
  key: string;
  why: string;
}
export type Decoded<T> = { value: T } | { fault: string };

export function decode<T>(schema: z.ZodType<T>, text: string): Decoded<T> {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { fault: 'It is not JSON' };
  }
  const result = schema.safeParse(json);
  if (result.success) return { value: result.data };
  const [issue] = result.error.issues;
  return { fault: [issue.path.join('.'), issue.message].filter(Boolean).join(': ') };
}

export interface LayerRead {
  data: LayerData;
  /** The layer that each part was written for. */
  writtenFor: Partial<Record<Part, string>>;
  faults: Fault[];
}

/** Reads what a layer has saved. What is not right is told, never guessed. */
export function decodeLayer(raw: Record<string, string>): LayerRead {
  const read: LayerRead = { data: {}, writtenFor: {}, faults: [] };
  for (const [key, text] of Object.entries(raw)) {
    if (!text) continue;
    if (!isPart(key)) {
      read.faults.push({ key, why: 'This version of the plugin does not know it' });
      continue;
    }
    const datum = decode(Datum, text);
    if ('fault' in datum) {
      read.faults.push({ key, why: datum.fault });
      continue;
    }
    const value = partSchemas[key].nullable().safeParse(datum.value.value);
    if (!value.success) {
      const [issue] = value.error.issues;
      const why = [issue.path.join('.'), issue.message].filter(Boolean).join(': ');
      read.faults.push({ key, why });
      continue;
    }
    Object.assign(read.data, { [key]: value.data });
    read.writtenFor[key] = datum.value.of;
  }
  return read;
}
