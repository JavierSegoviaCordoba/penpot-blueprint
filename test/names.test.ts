import { describe, expect, it } from 'vitest';
import type { LayerData } from '../src/format';
import { namesInClicks, openersOf } from '../src/model/names';
import { file, layer } from './files';

const fileOf = (...says: LayerData[]) =>
  file({ layers: says.map((one, at) => layer({ id: `${at}`, says: one })) });

describe('the names that are proposed', () => {
  it('are the ones of the clicks of that kind, once', () => {
    const read = fileOf(
      { click: { kind: 'outside', name: 'Help center' } },
      { click: { kind: 'outside', name: 'help center' } },
      { click: { kind: 'missing', name: 'Refunds' } },
      { click: { kind: 'missing' } },
    );
    expect(namesInClicks(read, 'outside')).toEqual([{ name: 'Help center', times: 2 }]);
    expect(namesInClicks(read, 'missing')).toEqual([{ name: 'Refunds', times: 1 }]);
  });

  it('are the usual ways in and the ones of the file', () => {
    const screen = { name: 'Trips', size: 'wide' as const, opens: 'page' as const };
    const read = fileOf(
      { screen: { ...screen, outside: 'A code on a ticket' } },
      { screen: { ...screen, outside: true } },
    );
    expect(openersOf(read)).toContain('A notification');
    expect(openersOf(read)).toContain('A code on a ticket');
    expect(openersOf(fileOf())).not.toContain('A code on a ticket');
  });
});
