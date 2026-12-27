import { readFileSync } from 'node:fs';
import { decode, DocumentSchema } from '../../format';
import { writesTo } from '../../model/document';
import { opsOf } from '../data';
import type { BlueprintCommand } from './command';

export const put: BlueprintCommand = {
  args: '<file> <blueprint.json>',
  summary: 'writes that JSON: each layer and each text of it ends as there, and the others stay',
  options: { whole: ['', 'the file ends as the JSON: what it does not have is taken away'] },
  writes: true,
  async run(c, [name, from]) {
    const document = decode(DocumentSchema, textOf(c, from));
    if ('fault' in document) return c.refuse(`${from}: ${document.fault}`);
    const id = await c.file(name);
    const file = await c.read(id);
    const lost = Object.keys(document.value.layers).filter((layer) => !file.layers.has(layer));
    if (lost.length) return c.refuse('these layers are not in the file', lost);
    return c.write(id, opsOf(writesTo(file, document.value, !!c.options.whole)));
  },
};

function textOf(c: Parameters<BlueprintCommand['run']>[0], from: string): string {
  try {
    return readFileSync(from, 'utf8');
  } catch {
    return c.refuse(`${from} cannot be read`);
  }
}
