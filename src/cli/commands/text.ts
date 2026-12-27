import { seenOf } from '../../model/file';
import { suggestKey } from '../../model/keys';
import { templateOf } from '../../model/pieces';
import { chooseKey, setPart } from '../../model/writes';
import { opsOf } from '../data';
import { type BlueprintCommand, said, targetOf } from './command';

export const text: BlueprintCommand = {
  args: '<file> <layer>',
  summary: 'a text is fixed, with a key that is proposed if it is not said; or data of the app',
  options: {
    key: ['key', 'the string that it says: payment.pay_now'],
    data: ['name', 'the app puts it: price'],
  },
  writes: true,
  async run(c, [name, of]) {
    const [asked, data] = [said(c, 'key'), said(c, 'data')];
    if (asked !== undefined && data !== undefined) return c.refuse('say --key or --data, not both');
    const { id, file, layer } = await targetOf(c, name, of);
    if (layer.kind !== 'text') return c.refuse(`"${layer.name}" is not a text`);
    if (data !== undefined) {
      return c.write(id, opsOf(setPart(layer, 'text', { kind: 'data', name: data })));
    }
    const before = seenOf(file, layer).data.text;
    const pieces = before?.kind === 'fixed' ? before.pieces : undefined;
    const template = templateOf(layer.words, pieces);
    const key = asked ?? suggestKey(file, layer, template);
    if (!c.json) c.say(key);
    const next = { kind: 'fixed' as const, key, ...(pieces && { pieces }) };
    return c.write(id, opsOf(chooseKey(file, layer, next, template)));
  },
};
