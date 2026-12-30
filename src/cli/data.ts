import type { Write } from '../bridge/messages';
import {
  decode,
  decodeLayer,
  fileKeys,
  Languages,
  namespace,
  Program,
  ScreenEntry,
  screenIdOf,
  stringKeyOf,
  Translations,
} from '../format';
import type { Datum, Operation } from './api';

export const opsOf = (writes: Write[]): Operation[] =>
  writes.map(({ target, key, value, was }) => ({
    op: 'plugin-data',
    ...(target !== 'file' && { id: target }),
    namespace,
    key,
    value,
    was,
  }));

/** Why a value is not right, or nothing. It is asked for everything that penpot-cli writes here. */
export function check({ in: place, id, key, value }: Datum): string | undefined {
  if (place === 'layer') return checkLayer(id, key, value);
  if (place !== 'file') return `Blueprint has nothing in a ${place}`;
  if (stringKeyOf(key)) return faultOf(decode(Translations, value));
  if (screenIdOf(key)) return faultOf(decode(ScreenEntry, value));
  switch (key) {
    case fileKeys.languages:
      return faultOf(decode(Languages, value));
    case fileKeys.program:
      return faultOf(decode(Program, value));
    case fileKeys.revision:
      return;
    default:
      return 'This version of Blueprint does not know it';
  }
}

const faultOf = (read: object) =>
  'fault' in read && typeof read.fault === 'string' ? read.fault : undefined;

const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

function checkLayer(id: string | undefined, key: string, value: string): string | undefined {
  const { faults, writtenFor } = decodeLayer({ [key]: value });
  if (faults.length) return faults[0].why;
  const [of] = Object.values(writtenFor);
  // A layer that is made in the same list of operations has a name there, and not its id.
  if (id && uuid.test(id) && of !== id)
    return `\`of\` has to be the id of the layer, and it is ${of}`;
}

/** An open window looks at both: it reads the file again, and says that a program is there. */
export const marks = () => ({
  [fileKeys.revision]: `${Date.now()}`,
  [fileKeys.program]: JSON.stringify({ name: 'penpot-cli', at: Date.now() } satisfies Program),
});
