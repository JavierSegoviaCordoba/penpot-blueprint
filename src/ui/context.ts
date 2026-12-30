import { createContext, useContext, useState } from 'react';
import type { File } from '../model/file';
import type { Problem } from '../model/problems';

export interface Opened {
  file: File;
  problems: Problem[];
  selected: string[];
  /** The theme of Penpot, `light` or `dark`. */
  theme: string;
}
export const OpenedContext = createContext<Opened>(null!);
export const useOpened = () => useContext(OpenedContext);

export type Tab = 'layer' | 'file' | 'preview';
export const TabContext = createContext<(tab: Tab) => void>(() => {});
export const useTab = () => useContext(TabContext);

interface Kept {
  route: string[];
  'screens.search': string;
  'texts.search': string;
  'texts.filter': 'all' | 'missing' | 'repeated' | 'unsaid';
  'preview.language': string;
  'preview.large': boolean;
  [open: `open.${string}`]: boolean;
}
const kept: Partial<Kept> = {};

/** The next row with that name is open when it appears. */
export const keepOpen = (id: string) => {
  kept[`open.${id}`] = true;
};

/** A state that is still there on coming back: what is open, where the person was, what was searched. */
export function useKept<N extends keyof Kept>(
  name: N,
  initial: Kept[N],
): [Kept[N], (value: Kept[N]) => void] {
  const [value, setValue] = useState<Kept[N]>(kept[name] ?? initial);
  const keep = (next: Kept[N]) => {
    kept[name] = next;
    setValue(next);
  };
  return [value, keep];
}
