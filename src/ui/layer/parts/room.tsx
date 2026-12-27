import { RectangleHorizontal } from 'lucide-react';
import type { Room } from '../../../format';
import { Row, Select } from '../../controls/Row';
import { Stepper } from '../../controls/Stepper';
import { TokenPicker } from '../../shared/TokenPicker';
import { isText, type PartView } from '../part';

const tooLong: Record<Room['tooLong'], string> = {
  wrap: 'More lines',
  ellipsis: 'Cut with …',
  shrink: 'Smaller letters',
  icon: 'Only its icon',
};

const linesOf = (room: Room) => (room.tooLong === 'wrap' ? 1 : room.lines);

const as = (next: Room['tooLong'], room: Room): Room =>
  next === 'wrap' ? { tooLong: next } : { lines: linesOf(room), tooLong: next };

export const room: PartView = {
  part: 'room',
  name: 'Space',
  icon: <RectangleHorizontal />,
  fits: isText,
  group: 'behaves',
  start: () => ({ lines: 1, tooLong: 'ellipsis' }),
  summary: ({ room }) => {
    if (!room) return '';
    if (room.tooLong === 'wrap') return 'As many lines as it needs';
    return `${room.lines} ${room.lines === 1 ? 'line' : 'lines'} · ${tooLong[room.tooLong]}`;
  },
  Panel: ({ data: { room }, set }) =>
    room && (
      <>
        <Row label="Too long">
          <Select
            label="Too long"
            value={room.tooLong}
            options={Object.entries(tooLong).map(([value, label]) => ({
              value: value as Room['tooLong'],
              label,
            }))}
            onChange={(next) => set('room', as(next, room))}
          />
        </Row>
        {room.tooLong !== 'wrap' && (
          <Row label="Lines at most">
            <Stepper
              label="Lines at most"
              value={room.lines}
              onChange={(lines) => set('room', { ...room, lines })}
            />
          </Row>
        )}
        {room.tooLong === 'shrink' && (
          <TokenPicker
            label="As small as"
            type="typography"
            none="The smallest typography"
            value={room.smallest}
            onPick={(smallest) => set('room', { ...room, smallest })}
          />
        )}
      </>
    ),
};
