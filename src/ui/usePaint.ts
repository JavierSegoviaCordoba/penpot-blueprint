import { useEffect, useRef } from 'react';
import type { File } from '../model/file';
import { paintsOf } from '../model/paints';
import { tell } from './bridge';

/**
 * Keeps the words with their own tokens as their tokens say. Penpot forgets them when the theme or the
 * text changes, so they are painted again when what they should be is another thing.
 */
export function usePaint(file: File | undefined) {
  const painted = useRef('');
  useEffect(() => {
    if (!file) return;
    const texts = paintsOf(file);
    const colors = file.tokens.map((token) => token.value).join();
    const now = JSON.stringify([file.raw.id, texts, colors]);
    if (now === painted.current) return;
    painted.current = now;
    if (texts.length) tell({ type: 'paint', texts });
  }, [file]);
}
