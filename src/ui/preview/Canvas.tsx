import { useLayoutEffect, useMemo, useRef } from 'react';
import type { Drawing } from '../../bridge/messages';
import type { Saying } from '../../model/saying';
import { withItsCorners } from './corners';
import { sceneOf } from './scene';
import { restoreWords, sayWords } from './words';

/** Its styles are the ones of the design and nothing of this window. */
const base = `:host { all: initial }
* { box-sizing: border-box }
.text-node-html, .text-node-html > .root { height: 100% }
.board > * { width: 100% !important; height: 100% !important; margin: 0; left: 0 !important; top: 0 !important }`;

/** Room around a layer when only its place is seen: little, so that its neighbours are not seen. */
const around = 8;

/** The board as wide as there is room, or only the place of a layer, with other words. */
export function Canvas({
  drawing,
  words,
  sayings,
  only,
}: {
  drawing: Drawing;
  /** What the texts say in the design, by layer. */
  words: Record<string, string>;
  sayings: Saying[];
  /** The layer that is seen, instead of the whole board. */
  only?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const scene = useMemo(() => sceneOf(drawing), [drawing]);
  useFonts(drawing.fonts);

  useLayoutEffect(() => {
    const element = host.current!;
    const root = element.shadowRoot ?? element.attachShadow({ mode: 'open' });
    const said = scene.cloneNode(true) as HTMLElement;
    for (const [id, text] of Object.entries(words)) restoreWords(said, id, text);
    for (const saying of sayings) if ('runs' in saying) sayWords(said, saying.id, saying.runs);
    const style = document.createElement('style');
    style.textContent = base + withItsCorners(drawing.css);
    const board = document.createElement('div');
    board.className = 'board';
    board.style.cssText = `position: absolute; overflow: hidden; display: flex; flex-direction: column; transform-origin: 0 0; width: ${drawing.width}px; height: ${drawing.height}px`;
    board.append(said);
    root.replaceChildren(style, board);

    const fit = () => {
      board.style.transform = 'none';
      const from = board.getBoundingClientRect();
      const of = only && findLayer(board, only)?.getBoundingClientRect();
      const part = of
        ? {
            x: of.x - from.x - around,
            y: of.y - from.y - around,
            width: of.width + 2 * around,
            height: of.height + 2 * around,
          }
        : { x: 0, y: 0, width: drawing.width, height: drawing.height };
      const largest = of ? 2 : 1;
      element.style.maxWidth = `${part.width * largest}px`;
      const scale = Math.min(element.clientWidth / part.width, largest);
      board.style.transform = `scale(${scale}) translate(${-part.x}px, ${-part.y}px)`;
      element.style.height = `${part.height * scale}px`;
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(element);
    void document.fonts?.ready.then(fit);
    return () => watch.disconnect();
  }, [scene, drawing, words, sayings, only]);

  return <div className="canvas" ref={host} />;
}

/** The element of a layer: Penpot puts the end of its id in its class. */
export const findLayer = (board: Element, id: string) =>
  board.querySelector(`[class*="${id.slice(24)}"]`);

/** A font is of the whole window: a part of it with its own styles cannot bring one. */
function useFonts(css: string) {
  useLayoutEffect(() => {
    const style = document.createElement('style');
    style.textContent = css;
    document.head.append(style);
    return () => style.remove();
  }, [css]);
}
