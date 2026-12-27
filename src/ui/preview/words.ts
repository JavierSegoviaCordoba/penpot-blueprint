import type { Run } from '../../model/saying';

/** Penpot writes it in the place of nothing, so that the line has its height. */
const nothing = '\u00a0';

const textOf = (scene: Element, id: string) =>
  scene.querySelector(`[id="html-text-node-${id}"] .paragraph-set`);
const linesOf = (text: Element) => [...text.querySelectorAll<HTMLElement>('p.paragraph')];
const piecesOf = (line: Element) => [...line.querySelectorAll<HTMLElement>('span.text-node')];

/** Puts other words in a text, each one with the look that `like` says. Not in one that is a vector. */
export function sayWords(scene: Element, id: string, runs: Run[]): boolean {
  const text = textOf(scene, id);
  const lines = text ? linesOf(text) : [];
  const looks = lines.flatMap(piecesOf);
  if (!text || !looks.length) return false;
  const starts = startsOf(lines);
  const lookAt = (place: number) =>
    looks[
      Math.max(
        0,
        starts.findLastIndex((at) => at <= place),
      )
    ];

  const said: HTMLElement[][] = [[]];
  for (const { text: words, like } of runs) {
    for (const [index, part] of words.split('\n').entries()) {
      if (index) said.push([]);
      const piece = lookAt(like).cloneNode() as HTMLElement;
      piece.textContent = part;
      said.at(-1)!.push(piece);
    }
  }
  text.replaceChildren(
    ...said.map((pieces, index) => {
      const line = (lines[index] ?? lines.at(-1)!).cloneNode() as HTMLElement;
      const full = pieces.filter((piece) => piece.textContent);
      if (!full.length) pieces[0].textContent = nothing;
      line.replaceChildren(...(full.length ? full : pieces.slice(0, 1)));
      return line;
    }),
  );
  return true;
}

/** Where each piece begins in the words of the text, where a line ends with one more letter. */
function startsOf(lines: HTMLElement[]): number[] {
  const starts: number[] = [];
  let at = 0;
  for (const line of lines) {
    for (const piece of piecesOf(line)) {
      starts.push(at);
      if (piece.textContent !== nothing) at += piece.textContent.length;
    }
    at++;
  }
  return starts;
}

/** Penpot cuts the long lines of its HTML, and those cuts would be seen: the words are the ones of the layer. */
export function restoreWords(scene: Element, id: string, words: string) {
  const text = textOf(scene, id);
  if (!text) return;
  const lines = words.split('\n');
  for (const [index, line] of linesOf(text).entries()) {
    if (lines[index]) restoreLine(piecesOf(line), lines[index]);
  }
}

const letters = (text: string) => text.replace(/\s/g, '').length;

/** The letters say where each piece ends; the spaces, only if it ends with them. */
function restoreLine(pieces: HTMLElement[], line: string) {
  let at = 0;
  for (const [index, piece] of pieces.entries()) {
    const start = at;
    const last = index === pieces.length - 1;
    for (let left = letters(piece.textContent); left > 0 && at < line.length; at++) {
      if (/\S/.test(line[at])) left--;
    }
    if (/\s$/.test(piece.textContent)) while (/\s/.test(line[at] ?? '')) at++;
    if (last) at = line.length;
    piece.textContent = line.slice(start, at);
  }
}
