import type { Drawing } from '../../bridge/messages';

/** The board as an element of this window, with what Penpot leaves out of its HTML put right. */
export function sceneOf(drawing: Drawing): HTMLElement {
  const scene = elementOf(drawing.html);
  // What is opened can have inside another one to open.
  for (;;) {
    const svg = vectorsOf(scene).find(({ id }) => drawing.opened[id]);
    if (!svg) break;
    const { children, style } = drawing.opened[svg.id];
    const box = svg.element.parentElement!;
    Object.assign(box.style, style);
    box.replaceChildren(...children.map(elementOf));
  }
  for (const { id, element } of vectorsOf(scene)) place(element, drawing.places[id]);
  return scene;
}

/** Penpot gives a layer, and after it each one of its layers once more. Only the first one is it. */
function elementOf(html: string): HTMLElement {
  const { body } = new DOMParser().parseFromString(html, 'text/html');
  const element = body.firstElementChild ?? document.createElement('div');
  makeSafe(element);
  return document.importNode(element, true) as HTMLElement;
}

/** A design can be of anybody, and nothing in it has to run here. */
function makeSafe(root: Element) {
  for (const script of root.querySelectorAll('script, iframe, object, embed')) script.remove();
  for (const element of [root, ...root.querySelectorAll('*')]) {
    for (const { name, value } of [...element.attributes]) {
      if (/^on/i.test(name) || /^\s*javascript:/i.test(value)) element.removeAttribute(name);
    }
  }
}

const prefix = 'screenshot-';

function vectorsOf(scene: Element) {
  return [...scene.querySelectorAll<SVGSVGElement>(`svg[id^="${prefix}"]`)].map((element) => ({
    element,
    id: element.id.slice(prefix.length),
  }));
}

/** The drawing of a layer is bigger than its box when it has a line around it: Penpot forgets it. */
function place(svg: SVGSVGElement, begins: [number, number] | undefined) {
  const [x, y] = (svg.getAttribute('viewBox') ?? '').split(/[\s,]+/).map(Number);
  // A turned layer inside a layout is placed from its middle.
  const turned = [...(svg.parentElement?.parentElement?.classList ?? [])].some((name) =>
    name.endsWith('-wrapper'),
  );
  if (!begins || turned || !Number.isFinite(x + y)) return;
  svg.style.transform = `translate(${round(x - begins[0])}px, ${round(y - begins[1])}px)`;
}

const round = (number: number) => Math.round(number * 1000) / 1000;
