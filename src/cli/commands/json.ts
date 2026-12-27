import { writeFileSync } from 'node:fs';
import { documentOf, saidOf } from '../../model/document';
import { seenOf } from '../../model/file';
import { type BlueprintCommand, said, targetOf } from './command';

export const json: BlueprintCommand = {
  args: '<file> [layer]',
  summary: 'what the file says, as one JSON; or a layer, and what it has from its component',
  options: { out: ['file.json', 'writes it there'] },
  async run(c, [name, of]) {
    const value = of ? await layerOf(c, name, of) : documentOf(await c.read(await c.file(name)));
    const text = JSON.stringify(value, null, 2);
    const out = said(c, 'out');
    if (out) writeFileSync(out, `${text}\n`);
    c.say(out ?? text);
    return 0;
  },
};

async function layerOf(c: Parameters<BlueprintCommand['run']>[0], name: string, of: string) {
  const { file, layer } = await targetOf(c, name, of);
  return {
    id: layer.id,
    name: layer.name,
    says: saidOf(file, layer),
    component: seenOf(file, layer).inherited,
  };
}
