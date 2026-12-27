import { useCallback, useEffect, useState } from 'react';
import type { Drawing } from '../../bridge/messages';
import { listen, tell } from '../bridge';

let last: Drawing | undefined;

/** The board of a layer, asked to Penpot each time that `version` is another one. */
export function useDrawing(id: string, version: string) {
  // The one of before stays in sight: it is almost always the same board.
  const [drawing, setDrawing] = useState(last);
  const [why, setWhy] = useState<string>();
  const [waiting, setWaiting] = useState(true);
  const ask = useCallback(() => {
    setWaiting(true);
    tell({ type: 'draw', id });
  }, [id]);
  useEffect(() => {
    const stop = listen((message) => {
      if (message.type !== 'drawing' || message.of !== id) return;
      last = message.drawing;
      setDrawing(message.drawing);
      setWhy(message.drawing ? undefined : (message.why ?? 'The layer is not there any more'));
      setWaiting(false);
    });
    ask();
    return stop;
  }, [id, version, ask]);
  return { drawing, why, waiting, ask };
}
