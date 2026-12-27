import { useEffect, useState } from 'react';
import type { ToWindow } from '../../bridge/messages';
import { listen, tell } from '../bridge';

type Drawn = ToWindow & { type: 'drawing' };

let last: Drawn | undefined;

/** The board of a layer, asked to Penpot, and again each time that the design is saved. */
export function useDrawing(id: string): Drawn | undefined {
  // The one of before stays in sight until the new one comes: it is almost always the same board.
  const [drawn, setDrawn] = useState(last);
  useEffect(() => {
    const ask = () => tell({ type: 'draw', id });
    const stop = listen((message) => {
      if (message.type === 'saved') ask();
      if (message.type !== 'drawing' || message.of !== id) return;
      last = message;
      setDrawn(message);
    });
    ask();
    return stop;
  }, [id]);
  return drawn;
}
