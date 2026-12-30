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
    chosen: ['', 'the app chooses it among several strings, as the label of a status'],
    data: ['name', 'the app puts it: price'],
    number: ['', 'with --data, it is a number: without it, 007 stays 007'],
  },
  writes: true,
  async run(c, [name, of]) {
    const [asked, data] = [said(c, 'key'), said(c, 'data')];
    if (data !== undefined && (asked !== undefined || c.options.chosen)) {
      return c.refuse('--data is alone: a text of the app has no --key nor --chosen');
    }
    if (c.options.number && data === undefined) return c.refuse('--number is only for --data');
    const { id, file, layer } = await targetOf(c, name, of);
    if (layer.kind !== 'text') return c.refuse(`"${layer.name}" is not a text`);
    const before = seenOf(file, layer).data.text;
    if (data !== undefined) {
      const number = c.options.number || (before?.kind === 'data' && before.number);
      const next = { kind: 'data' as const, name: data, ...(number && { number: true as const }) };
      return c.write(id, opsOf(setPart(layer, 'text', next)));
    }
    const { pieces, chosen } = before?.kind === 'fixed' ? before : {};
    const template = templateOf(layer.words, pieces);
    const key = asked ?? suggestKey(file, layer, template);
    if (!c.json) c.say(key);
    const next = {
      kind: 'fixed' as const,
      key,
      ...((chosen || c.options.chosen) && { chosen: true as const }),
      ...(pieces && { pieces }),
    };
    return c.write(id, opsOf(chooseKey(file, layer, next, template)));
  },
};
