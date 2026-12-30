import { type LayerData, partNames, isPart, type Part, partSchemas } from '../../format';
import { say, unsay } from '../../model/component';
import { opsOf } from '../data';
import { type BlueprintCommand, targetOf } from './command';

export const set: BlueprintCommand = {
  args: '<file> <layer> <part> [value]',
  summary: `one part of a layer, as JSON; null takes away what its component says. Parts: ${partNames.join(', ')}`,
  options: { reset: ['', 'it says nothing of its own: it is again as its component'] },
  writes: true,
  async run(c, [name, of, part, value]) {
    if (!isPart(part)) return c.refuse(`there is no part "${part}"`, [partNames.join(', ')]);
    if (!c.options.reset === (value === undefined)) return c.refuse('say a value, or --reset');
    const read = value === undefined ? undefined : valueOf(part, value);
    if (read && 'fault' in read) return c.refuse(`${part}: ${read.fault}`);
    const { id, file, layer } = await targetOf(c, name, of);
    return c.write(id, opsOf(read ? say(file, layer, part, read.value) : unsay(file, layer, part)));
  },
};

/** `vertical` is the same as `"vertical"`. */
function valueOf<P extends Part>(
  part: P,
  text: string,
): { value: LayerData[P] } | { fault: string } {
  let json: unknown = text;
  try {
    json = JSON.parse(text);
  } catch {
    // It is not JSON, so it is the words themselves.
  }
  const result = partSchemas[part].nullable().safeParse(json);
  if (result.success) return { value: result.data as LayerData[P] };
  const [issue] = result.error.issues;
  return { fault: [issue.path.join('.'), issue.message].filter(Boolean).join(': ') };
}
