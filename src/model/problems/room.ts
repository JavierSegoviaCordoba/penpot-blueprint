import type { Room } from '../../format';
import type { File, Layer } from '../file';
import { setPart } from '../writes';
import { aboutLayer, dataOf, type Found, isAsked, type Rule, whereIs } from './problem';

/** Nobody chose what happens when a text is longer: in another language, or with a larger font. */
export const textsWithoutRoom: Rule = {
  id: 'text-without-room',
  group: 'Texts that do not say what happens if they are too long',
  find(file) {
    const texts = textsOf(file);
    const amounts = saidAsAmounts(texts);
    const drawn = notNeeded(file);
    return texts
      .filter((layer) => !layer.origins.length && !dataOf(file, layer).room && !drawn(layer))
      .map((layer) => {
        const room = roomOf(layer, amounts.has(sameText(layer)));
        const autoFix = room && { label: said(room), writes: setPart(layer, 'room', room) };
        return { ...aboutLayer(file, layer), ...(autoFix && { autoFix }) };
      });
  },
};

/** `1,234…` is another number. */
export const amountsWithEllipsis: Rule = {
  id: 'amount-with-ellipsis',
  group: 'Amounts of money that would lose a number',
  find(file) {
    const found = new Map<string, Found>();
    for (const layer of textsOf(file)) {
      const { room } = dataOf(file, layer);
      if (!isAmount(layer.words) || !isAsked(layer)) continue;
      if (room?.tooLong !== 'ellipsis' && room?.tooLong !== 'icon') continue;
      const source = layer.origins.at(-1) ?? layer.id;
      const before = found.get(source);
      if (before) before.layers.push(layer.id);
      else found.set(source, cutAmount(file, layer));
    }
    return [...found.values()];
  },
};

function cutAmount(file: File, layer: Layer): Found {
  const about = aboutLayer(file, layer);
  if (layer.origins.length) {
    const of = layer.component && `, a copy of ${layer.component}`;
    return { ...about, detail: `${whereIs(file, layer)}${of}: say it in the component` };
  }
  const room = amountRoom(layer);
  const proposal = { label: said(room), writes: setPart(layer, 'room', room) };
  return { ...about, proposals: [proposal] };
}

const textsOf = (file: File) =>
  [...file.layers.values()].filter(
    (layer) => layer.kind === 'text' && !layer.aside && layer.words.trim(),
  );

/** An amount of money, as `1,234.50 €`, and not a phrase with one. */
function isAmount(words: string): boolean {
  const digits = words.match(/\d/g)?.length ?? 0;
  return digits > 0 && /\p{Sc}/u.test(words) && digits >= (words.match(/\p{L}/gu)?.length ?? 0);
}

/** The variants of a component have the same text by its name, and a text alone is only itself. */
const sameText = ({ id, name, component }: Layer) => (component ? `${component} ${name}` : id);

/** The texts that are an amount in some copy of the file, or in some variant. */
function saidAsAmounts(texts: Layer[]): Set<string> {
  const byId = new Map(texts.map((layer) => [layer.id, layer]));
  const amounts = texts.filter(({ words }) => isAmount(words));
  return new Set(
    amounts.flatMap((layer) =>
      [layer.id, ...layer.origins].flatMap((id) => {
        const followed = byId.get(id);
        return followed ? [sameText(followed)] : [];
      }),
    ),
  );
}

/** What is written in a field scrolls in it, and what the app draws by hand is not made of these. */
function notNeeded(file: File): (layer: Layer) => boolean {
  const fields = new Set<string>();
  const byHand = new Set<string>();
  for (const layer of file.layers.values()) {
    if (!layer.root) continue;
    const { field, custom } = dataOf(file, layer);
    if (field) fields.add(layer.component);
    if (custom) byHand.add(layer.component);
  }
  return ({ component, name }) =>
    byHand.has(component) || (fields.has(component) && name.trim().toLowerCase() === 'value');
}

/** What the box of the text in the design already says. */
function roomOf(layer: Layer, amount: boolean): Room | undefined {
  if (amount) return amountRoom(layer);
  const { box } = layer;
  if (!box) return;
  if (box.grows === 'height') return { tooLong: 'wrap' };
  if (!box.lines) return;
  if (box.grows === 'width' && box.lines > 1) return { tooLong: 'wrap' };
  return { lines: box.lines, tooLong: 'ellipsis' };
}

/** Only the texts of a component can get smaller. */
const amountRoom = ({ component }: Layer): Room =>
  component ? { lines: 1, tooLong: 'shrink' } : { tooLong: 'wrap' };

function said(room: Room): string {
  if (room.tooLong === 'wrap') return 'Take more lines';
  if (room.tooLong === 'shrink') return 'Make its letters smaller';
  return `Cut with … after ${room.lines} ${room.lines === 1 ? 'line' : 'lines'}`;
}
