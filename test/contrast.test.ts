import { describe, expect, it } from 'vitest';
import { readableTheme } from '../src/ui/contrast';

describe('the paper of the words with color', () => {
  it('is the one of Penpot when everything is read on it', () => {
    expect(readableTheme([], 'dark')).toBe('dark');
    expect(readableTheme(['#4BD394'], 'dark')).toBe('dark');
    expect(readableTheme(['#066B3C'], 'light')).toBe('light');
  });

  it('is the other one when a color is not read', () => {
    expect(readableTheme(['#066B3C'], 'dark')).toBe('light');
    expect(readableTheme(['#A9BBFF'], 'light')).toBe('dark');
  });
});
