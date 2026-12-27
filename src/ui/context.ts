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

const kept = new Map<string, unknown>();

/** The next row with that name is open when it appears. */
export const keepOpen = (id: string) => kept.set(`open.${id}`, true);

/** A state that is still there on coming back: what is open, where the person was, what was searched. */
export function useKept<T>(name: string, initial: T): [T, (value: T) => void] {
  const [value, setValue] = useState<T>(kept.has(name) ? (kept.get(name) as T) : initial);
  const keep = (next: T) => {
    kept.set(name, next);
    setValue(next);
  };
  return [value, keep];
}
