import type { Token } from '../../bridge/messages';
import type { File, Layer } from '../file';
import { aboutLayer, dataOf, type Rule, sayersOf } from './problem';

type Named = [type: Token['type'], name: string | undefined];

/** The words are painted, and the times are taken, from a token that is not there: nothing happens. */
export const goneTokens: Rule = {
  id: 'token-is-gone',
  group: 'Tokens that are not in the file',
  find: (file) => {
    const there = new Set(file.tokens.map(({ type, name }) => `${type} ${name}`));
    const layers = (['text', 'room', 'field'] as const).flatMap((part) => sayersOf(file, part));
    return [...new Set(layers)].flatMap((layer) => {
      const gone = namedBy(file, layer)
        .filter(([type, name]) => name && !there.has(`${type} ${name}`))
        .map(([, name]) => name);
      if (!gone.length) return [];
      return { ...aboutLayer(file, layer), detail: [...new Set(gone)].join(', ') };
    });
  },
};

function namedBy(file: File, layer: Layer): Named[] {
  const { text, room, field } = dataOf(file, layer);
  const pieces = (text?.kind === 'fixed' && text.pieces) || [];
  return [
    ...pieces.flatMap(({ color, weight, typography }): Named[] => [
      ['color', color],
      ['fontWeights', weight],
      ['typography', typography],
    ]),
    ['typography', room && 'smallest' in room ? room.smallest : undefined],
    ['number', field?.duration],
  ];
}
