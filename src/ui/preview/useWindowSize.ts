import { useEffect } from 'react';
import { tell } from '../bridge';

let now = false;
let closing: ReturnType<typeof setTimeout> | undefined;

const resize = (large: boolean) => {
  if (large === now) return;
  now = large;
  tell({ type: 'size', large });
};

/** The window is large while the view is, and small again when it is closed. */
export function useWindowSize(large: boolean) {
  useEffect(() => {
    clearTimeout(closing);
    resize(large);
    // Another layer is another view, which comes at once: the window does not jump in between.
    return () => {
      closing = setTimeout(() => resize(false));
    };
  }, [large]);
}
