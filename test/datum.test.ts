import { describe, expect, it } from 'vitest';
import { decodeLayer, encodePart } from '../src/format';

const count = { name: 'count', words: '3' };

describe('what a layer has saved', () => {
  it('comes back as it was written, with the layer that it was written for', () => {
    const read = decodeLayer({
      click: encodePart('layer-1', { kind: 'link', url: 'https://example.com' }),
      room: encodePart('layer-1', null),
    });
    expect(read.data).toEqual({ click: { kind: 'link', url: 'https://example.com' }, room: null });
    expect(read.writtenFor).toEqual({ click: 'layer-1', room: 'layer-1' });
    expect(read.faults).toEqual([]);
  });

  it.each([
    ['click', { kind: 'outside', name: 'Help center', back: { id: 'b', name: 'Orders' } }],
    ['click', { kind: 'missing', name: 'Refunds' }],
    ['click', { kind: 'missing' }],
    ['screen', { name: 'Menu', size: 'narrow', opens: 'drawer', outside: 'A notification' }],
    ['screen', { name: 'Orders', size: 'wide', opens: 'page', outside: true }],
    ['text', { kind: 'fixed', key: 'status.paid', chosen: true }],
    ['room', { lines: 1, tooLong: 'shrink', smallest: 'type.small' }],
    ['room', { tooLong: 'wrap' }],
    ['field', { type: 'text', focusedVariant: 'state = typing', duration: 'motion.fast' }],
    ['keyboard', { keys: { arrowRight: 'increment', escape: 'dismiss' } }],
    ['effects', { glow: 'shadow' }],
    ['notice', 'underConstruction'],
    ['text', { kind: 'data', name: 'count', number: true }],
    ['text', { kind: 'fixed', key: 'seats', pieces: [{ ...count, data: true, number: true }] }],
    ['progress', 'width'],
    ['progress', 'height'],
    ['variants', {}],
    [
      'variants',
      { selected: 'checked = yes', disabled: 'state = disabled', chosenByApp: ['tone'] },
    ],
  ])('can say it: %s %o', (part, value) => {
    const read = decodeLayer({ [part]: encodePart('layer-1', value) });
    expect(read.faults).toEqual([]);
    expect(read.data).toEqual({ [part]: value });
  });

  it.each([
    ['screen', { name: 'Orders', size: 'wide', opens: 'page', outside: false }],
    ['keyboard', { keys: { space: 'increment' } }],
    ['keyboard', { keys: { escape: 'explode' } }],
    ['notice', true],
    ['text', { kind: 'data', name: 'count', number: false }],
    ['text', { kind: 'fixed', key: 'seats', pieces: [{ ...count, number: true }] }],
    ['progress', 'depth'],
    ['variants', { chosenByApp: [] }],
    ['variants', { selected: true }],
    ['room', { tooLong: 'ellipsis' }],
    ['room', { lines: 2, tooLong: 'wrap' }],
  ])('cannot say it: %s %o', (part, value) => {
    expect(decodeLayer({ [part]: encodePart('layer-1', value) }).faults).toHaveLength(1);
  });

  it('tells what is not right and keeps the rest', () => {
    const read = decodeLayer({
      click: '{ not json',
      room: encodePart('layer-1', { lines: 0, tooLong: 'ellipsis' }),
      dance: encodePart('layer-1', true),
      scroll: encodePart('layer-1', 'vertical'),
    });
    expect(read.data).toEqual({ scroll: 'vertical' });
    expect(read.faults.map((fault) => fault.key)).toEqual(['click', 'room', 'dance']);
  });

  it('is nothing when the key was emptied', () => {
    expect(decodeLayer({ click: '' })).toEqual({ data: {}, writtenFor: {}, faults: [] });
  });
});
