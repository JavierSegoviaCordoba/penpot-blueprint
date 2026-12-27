import { describe, expect, it } from 'vitest';
import type { Drawing } from '../src/bridge/messages';
import { withItsCorners } from '../src/ui/preview/corners';
import { sceneOf } from '../src/ui/preview/scene';
import { restoreWords, sayWords } from '../src/ui/preview/words';

/** A text as Penpot gives it: its paragraphs, and the class of each piece. */
const text = (id: string, ...paragraphs: [name: string, words: string][][]) =>
  `<div class="shape text label-${id}"><div class="text-node-html" id="html-text-node-${id}"><div class="root rich-text"><div class="paragraph-set">${paragraphs
    .map(
      (p) =>
        `<p class="paragraph">${p.map(([c, w]) => `<span class="text-node ${c}">${w}</span>`).join('')}</p>`,
    )
    .join('')}</div></div></div></div>`;
const drawing = (html: string, rest: Partial<Drawing> = {}): Drawing => ({
  id: 'home',
  name: 'Home',
  width: 360,
  height: 640,
  html,
  css: '',
  fonts: '',
  places: {},
  opened: {},
  words: {},
  seen: [],
  ...rest,
});
const pieces = (scene: Element) =>
  [...scene.querySelectorAll('p')].map((p) =>
    [...p.querySelectorAll('span')].map((s) => [
      s.className.replace('text-node ', ''),
      s.textContent,
    ]),
  );

describe('the HTML of Penpot', () => {
  it('is only its first element: the others are what is inside, once more', () => {
    const scene = sceneOf(
      drawing('<!-- a --><div class="a"><i class="b"></i></div><i class="b"></i>'),
    );
    expect(scene.outerHTML).toBe('<div class="a"><i class="b"></i></div>');
  });

  it('runs nothing', () => {
    const scene = sceneOf(
      drawing('<div><script>1</script><svg onload="1"><a href="javascript:1"></a></svg></div>'),
    );
    expect(scene.innerHTML).toBe('<svg><a></a></svg>');
  });

  it('has each vector where it begins, also with a line around it', () => {
    const svg = '<div class="glyph"><svg id="screenshot-g" viewBox="98 198 24 24"></svg></div>';
    const scene = sceneOf(drawing(`<div>${svg}</div>`, { places: { g: [100, 200] } }));
    expect(scene.querySelector('svg')!.style.transform).toBe('translate(-2px, -2px)');
  });

  it('has its bottom corners where they are', () => {
    expect(withItsCorners('border-end-start-radius: 8px; border-start-end-radius: 4px')).toBe(
      'border-end-end-radius: 8px; border-start-end-radius: 4px',
    );
  });

  it('has the layers of a box that Penpot gives as one vector', () => {
    const box = '<div class="box"><svg id="screenshot-b" viewBox="0 0 1 1"></svg></div>';
    const inner = '<div class="in"><svg id="screenshot-c" viewBox="0 0 1 1"></svg></div>';
    const scene = sceneOf(
      drawing(`<div>${box}</div>`, {
        opened: {
          b: { children: [`${inner}<i></i>`, text('a', [['x', 'Pay']])], style: { width: 'auto' } },
          c: { children: [text('d', [['y', 'Now']])], style: {} },
        },
      }),
    );
    expect(scene.querySelector<HTMLElement>('.box')!.style.width).toBe('auto');
    expect(scene.querySelector('.box > .in > .label-d')).toBeTruthy();
    expect(scene.querySelector('.box > .label-a')).toBeTruthy();
    expect(scene.querySelector('svg')).toBeNull();
  });
});

describe('other words in a text', () => {
  it('have the look of the ones that they come from', () => {
    const scene = sceneOf(
      drawing(
        text('a', [
          ['plain', 'Read the '],
          ['bold', 'terms'],
        ]),
      ),
    );
    const runs = [
      { text: 'Las ', like: 0 },
      { text: 'condiciones', like: 9 },
      { text: ', léelas', like: 0 },
    ];
    expect(sayWords(scene, 'a', runs)).toBe(true);
    expect(pieces(scene)).toEqual([
      [
        ['plain', 'Las '],
        ['bold', 'condiciones'],
        ['plain', ', léelas'],
      ],
    ]);
  });

  it('have the paragraphs of the translation', () => {
    const scene = sceneOf(drawing(text('a', [['one', 'Hi']], [['two', 'Jane']])));
    sayWords(scene, 'a', [
      { text: 'Hola\n', like: 0 },
      { text: 'Jane\n\nDoe', like: 3 },
    ]);
    expect(pieces(scene)).toEqual([
      [['one', 'Hola']],
      [['two', 'Jane']],
      [['two', '\u00a0']],
      [['two', 'Doe']],
    ]);
  });

  it('cannot be in a text that is only a vector', () => {
    expect(sayWords(sceneOf(drawing('<div></div>')), 'a', [{ text: 'Hola', like: 0 }])).toBe(false);
  });

  it('are the ones of the design again where Penpot cut the lines of its HTML', () => {
    const scene = sceneOf(
      drawing(
        text(
          'a',
          [
            ['x', 'Read\n      the '],
            ['y', 'terms  of\nuse'],
          ],
          [['z', '\u00a0']],
        ),
      ),
    );
    restoreWords(scene, 'a', 'Read the terms of use\n');
    expect(pieces(scene)).toEqual([
      [
        ['x', 'Read the '],
        ['y', 'terms of use'],
      ],
      [['z', '\u00a0']],
    ]);
  });
});
