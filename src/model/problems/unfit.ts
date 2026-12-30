import type { Room } from '../../format';
import { type File, type Layer, seenOf } from '../file';
import { same } from '../same';
import { resetPart } from '../writes';
import { aboutLayer, type Found, type Rule, sayersOf } from './problem';
import { saying } from './room';

/** What a text does when it is too long depends on where it is. */
export const unfitRooms: Rule = {
  id: 'room-not-possible-here',
  group: 'Texts that cannot do that when they are too long',
  find: (file) => sayersOf(file, 'room').flatMap((layer) => about(file, layer) ?? []),
};

function about(file: File, layer: Layer): Found | undefined {
  const { data, inherited } = seenOf(file, layer);
  const room = data.room!;
  const found = aboutLayer(file, layer);
  if (layer.origins.length) {
    if (canChange(room, inherited.room)) return;
    return {
      ...found,
      detail: 'a copy can only change its lines, or leave only the icon: say it in the component',
      proposals: [{ label: 'As its component', writes: resetPart(layer, 'room') }],
    };
  }
  if (layer.component || (room.tooLong !== 'shrink' && room.tooLong !== 'icon')) return;
  return {
    ...found,
    detail: `only the texts of a component can ${room.tooLong === 'icon' ? 'leave only the icon' : 'get smaller'}`,
    proposals: [
      saying(layer, { tooLong: 'wrap' }),
      saying(layer, { lines: room.lines, tooLong: 'ellipsis' }),
    ],
  };
}

const smallestOf = (room: Room | null | undefined) =>
  room && 'smallest' in room ? room.smallest : undefined;

function canChange(room: Room, ofComponent: Room | null | undefined): boolean {
  if (same(room, ofComponent)) return true;
  const smallest = smallestOf(room);
  if (smallest && smallest !== smallestOf(ofComponent)) return false;
  const before = ofComponent?.tooLong ?? 'ellipsis';
  const onlyLines = (way: Room['tooLong']) => way === 'ellipsis' || way === 'wrap';
  return (
    room.tooLong === before ||
    (onlyLines(room.tooLong) && onlyLines(before)) ||
    (room.tooLong === 'icon' && before === 'ellipsis')
  );
}
