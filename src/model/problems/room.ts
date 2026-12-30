import type { Room } from '../../format';
import { isAmount } from '../amounts';
import type { File, Layer } from '../file';
import { setPart } from '../writes';
import { aboutLayer, dataOf, type Fix, type Found, isAsked, type Rule } from './problem';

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
        const about = aboutLayer(file, layer);
        // Its box would cut it, or nobody would see that it takes another line.
        if (amounts.has(layer.id))
          return { ...about, proposals: [saying(layer, amountRoom(layer))] };
        const room = roomOf(layer);
        return room ? { ...about, autoFix: saying(layer, room) } : about;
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
      if (!room || !cuts(room)) continue;
      const source = layer.origins.at(-1) ?? layer.id;
      const before = found.get(source);
      if (before) before.layers.push(layer.id);
      else found.set(source, cutAmount(file, layer));
    }
    return [...found.values()];
  },
};

/** With more lines than one, an amount takes them before its ellipsis. */
const cuts = (room: Room) =>
  (room.tooLong === 'ellipsis' || room.tooLong === 'icon') && room.lines === 1;

function cutAmount(file: File, layer: Layer): Found {
  const about = aboutLayer(file, layer);
  if (layer.origins.length) {
    const of = layer.component && `a copy of ${layer.component}: `;
    return { ...about, detail: `${of}say it in the component` };
  }
  return { ...about, proposals: [saying(layer, amountRoom(layer))] };
}

export const saying = (layer: Layer, room: Room): Fix => ({
  label: said(room),
  writes: setPart(layer, 'room', room),
});

const textsOf = (file: File) =>
  [...file.layers.values()].filter(
    (layer) => layer.kind === 'text' && !layer.aside && layer.words.trim(),
  );

/** The texts that are an amount, also only in some copy of the file. */
const saidAsAmounts = (texts: Layer[]) =>
  new Set(
    texts.filter(({ words }) => isAmount(words)).flatMap(({ id, origins }) => [id, ...origins]),
  );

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
function roomOf({ box }: Layer): Room | undefined {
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
