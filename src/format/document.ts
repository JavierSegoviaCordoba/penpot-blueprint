import { z } from 'zod';
import { type LayerData, LayerSchema } from './layer';
import { Languages, Translations } from './strings';

/** The whole file as one JSON. It is what the window shows, and what other programs exchange. */
export const DocumentSchema = z.strictObject({
  $schema: z.string().optional(),
  version: z.literal(1),
  languages: Languages,
  strings: z.record(z.string(), Translations),
  /** By the id of the layer. */
  layers: z.record(z.string(), LayerSchema),
});

export interface Document {
  $schema?: string;
  version: 1;
  languages: string[];
  strings: Record<string, Translations>;
  layers: Record<string, LayerData>;
}
