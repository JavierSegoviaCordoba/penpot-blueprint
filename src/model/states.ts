import type { File, Layer } from './file';
import { countNames } from './names';
import { screenOf } from './screens';

const screensOf = (file: File) =>
  file.boards.flatMap(({ id }) => {
    const layer = file.layers.get(id);
    return layer ? [{ board: id, ...screenOf(file, layer) }] : [];
  });

/** The states that the screens of the file have, and in how many. */
export function statesOf(file: File): { name: string; screens: number }[] {
  const states = screensOf(file).flatMap(({ state }) => state ?? []);
  return countNames(states).map(({ name, times }) => ({ name, screens: times }));
}

/** The boards that draw the same screen for the same window, first the one without a state. */
export function statesOfScreen(file: File, layer: Layer): { board: string; state?: string }[] {
  const { name, size } = screenOf(file, layer);
  return screensOf(file)
    .filter((screen) => screen.name === name)
    .filter((screen) => screen.size === size || screen.size === 'both' || size === 'both')
    .map(({ board, state }) => ({ board, state }))
    .sort((a, b) => (a.state ?? '').localeCompare(b.state ?? ''));
}
