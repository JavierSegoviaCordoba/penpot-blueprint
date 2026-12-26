import { describe, expect, it } from 'vitest';
import { decodeLayer, encodePart } from '../src/format';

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
