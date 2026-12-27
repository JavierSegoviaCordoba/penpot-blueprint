import { describe, expect, it } from 'vitest';
import { programOf } from '../src/model/program';

const wrote = (at: number) => ({ program: JSON.stringify({ name: 'penpot-cli', at }) });

describe('the program that is connected', () => {
  it('is the one that wrote less than a minute ago', () => {
    expect(programOf(wrote(1000), 11_000)).toEqual({ name: 'penpot-cli', left: 50_000 });
    expect(programOf(wrote(1000), 61_000)).toBeUndefined();
    expect(programOf({}, 1000)).toBeUndefined();
  });

  it('does not stay for longer when its clock is ahead', () => {
    expect(programOf(wrote(900_000), 1000)?.left).toBe(60_000);
  });

  it('is nobody when the data cannot be read', () => {
    expect(programOf({ program: 'yes' }, 1000)).toBeUndefined();
  });
});
