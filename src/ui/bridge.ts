import { useEffect, useLayoutEffect, useMemo, useReducer, useState } from 'react';
import { flushSync } from 'react-dom';
import type { ToPlugin, ToWindow, Write } from '../bridge/messages';
import { assemble, follow, nothingYet } from './follow';
import { Turns } from './turns';

export const tell = (message: ToPlugin) => parent.postMessage(message, '*');

/** Asks for changes. What comes back is what the file has. */
export const save = (writes: Write[]) => {
  if (!writes.length) return;
  tell({ type: 'write', id: turns.save(), writes });
};
/** Runs it when everything that was asked has its answer, and says if all of it is in the file. */
export const whenSaved = (action: (isSaved: boolean) => void) => turns.whenSaved(action);
export const goTo = (id: string) => tell({ type: 'go', id });

export const listen = (react: (message: ToWindow) => void) => {
  // Only what comes from Penpot, whose window has this one inside.
  const onMessage = ({ data, source }: MessageEvent<ToWindow>) => {
    if (source === parent) react(data);
  };
  addEventListener('message', onMessage);
  return () => removeEventListener('message', onMessage);
};

let show: (message: ToWindow) => void = () => {};
const turns = new Turns((message, atOnce) => {
  if (atOnce) flushSync(() => show(message));
  else show(message);
});

export function usePenpot() {
  const [state, dispatch] = useReducer(follow, nothingYet);
  useEffect(() => {
    show = dispatch;
    const stops = [turns.listen(), listen((message) => turns.receive(message))];
    // The person comes back from the design, where any text can be another one now.
    const back = () => tell({ type: 'back' });
    addEventListener('focus', back);
    tell({ type: 'ready' });
    return () => {
      for (const stop of stops) stop();
      removeEventListener('focus', back);
    };
  }, []);
  useLayoutEffect(() => {
    if (state.header) document.documentElement.dataset.theme = state.theme;
  }, [state.header, state.theme]);
  const raw = useMemo(
    () => assemble(state),
    [state.header, state.pages, state.loose, state.unread],
  );
  return {
    raw,
    selected: state.selected,
    theme: state.theme,
    notSaved: state.notSaved,
    unread: Object.values(state.unread),
    /** How many pages are still to be read. */
    toRead: state.header
      ? state.header.pages.filter((id) => !state.pages[id] && !state.unread[id]).length
      : 0,
    dismiss: () => dispatch({ type: 'dismiss' }),
  };
}

const pictures = new Map<string, string>();
const asked = new Set<string>();

/** The picture of a board, asked to Penpot only once. */
export function usePicture(id: string): string | undefined {
  const [url, setUrl] = useState(pictures.get(id));
  useEffect(() => {
    setUrl(pictures.get(id));
    if (pictures.has(id)) return;
    const stop = listen((message) => {
      if (message.type !== 'picture' || message.id !== id) return;
      if (!pictures.has(id)) {
        const blob = new Blob([new Uint8Array(message.bytes)], { type: 'image/png' });
        pictures.set(id, URL.createObjectURL(blob));
      }
      setUrl(pictures.get(id));
    });
    if (!asked.has(id)) {
      asked.add(id);
      tell({ type: 'picture', id });
    }
    return stop;
  }, [id]);
  return url;
}
