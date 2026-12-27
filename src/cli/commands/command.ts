import type { File, Layer } from '../../model/file';
import type { Command, Context } from '../api';

export type BlueprintCommand = Command<File>;
export type BlueprintContext = Context<File>;

export interface Target {
  id: string;
  file: File;
  layer: Layer;
}

/** The file and one of its layers, by their names. */
export async function targetOf(c: BlueprintContext, name: string, of: string): Promise<Target> {
  const id = await c.file(name);
  const target = await c.layer(id, of);
  const file = await c.read(id);
  const layer = file.layers.get(target) ?? c.refuse(`there is no layer "${of}"`);
  return { id, file, layer };
}

/** An option that has a value, or nothing. */
export const said = (c: BlueprintContext, name: string): string | undefined => {
  const value = c.options[name];
  return typeof value === 'string' ? value : undefined;
};
