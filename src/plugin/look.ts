import type { Fill, Stroke } from '@penpot/plugin-types';

export const listOf = <T>(list: T[] | 'mixed' | undefined): T[] =>
  Array.isArray(list) ? list : [];

/** The fills and the lines of a box, in CSS. */
export function lookOf(fills: Fill[] | 'mixed', strokes: Stroke[]): Record<string, string> {
  const paints = listOf(fills).map(({ fillColor, fillOpacity }) => colorOf(fillColor, fillOpacity));
  const lines = strokes.flatMap(linesOf);
  return {
    ...(paints.length && {
      background: paints.map((color) => `linear-gradient(${color}, ${color})`).join(', '),
    }),
    ...(lines.length && { boxShadow: lines.join(', ') }),
  };
}

function linesOf(stroke: Stroke): string[] {
  if (stroke.strokeStyle === 'none') return [];
  const color = colorOf(stroke.strokeColor, stroke.strokeOpacity);
  const width = stroke.strokeWidth ?? 1;
  const outside = { outer: width, inner: 0, center: width / 2 }[stroke.strokeAlignment ?? 'center'];
  const inside = width - outside;
  return [
    ...(outside ? [`0 0 0 ${outside}px ${color}`] : []),
    ...(inside ? [`inset 0 0 0 ${inside}px ${color}`] : []),
  ];
}

/** Penpot forgets in its CSS the color of a text whose opacity nobody wrote, and it would be black. */
export function forgottenColor(fills: Fill[] | 'mixed'): string | undefined {
  const fill = listOf(fills)[0];
  if (fill?.fillColor && fill.fillOpacity == null) return colorOf(fill.fillColor, 1);
}

/** Penpot gives `null` for an opacity that nobody wrote. */
function colorOf(hex: string | null | undefined, opacity: number | null | undefined): string {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt((hex ?? '#000000').slice(at, at + 2), 16));
  return `rgba(${r}, ${g}, ${b}, ${opacity ?? 1})`;
}
