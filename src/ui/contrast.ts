const paper: Record<string, string> = { light: '#ffffff', dark: '#171a21' };
/** What a big text needs. */
const enough = 3;

function luminance(color: string): number | undefined {
  const [, digits] = /^#([\da-f]{6})/i.exec(color) ?? [];
  if (!digits) return;
  const [r, g, b] = [0, 2, 4].map((at) => {
    const part = Number.parseInt(digits.slice(at, at + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [one, two] = [luminance(a), luminance(b)];
  if (one === undefined || two === undefined) return Number.POSITIVE_INFINITY;
  return (Math.max(one, two) + 0.05) / (Math.min(one, two) + 0.05);
}

/**
 * The theme where the colors of a design are read. The design can be light in a dark Penpot, and its
 * colors are shown as they are, so what changes is the paper.
 */
export function readableTheme(colors: string[], theme: string): string {
  const worst = (paperOf: string) =>
    Math.min(...colors.map((color) => contrast(color, paper[paperOf])));
  if (worst(theme) >= enough) return theme;
  return worst('light') >= worst('dark') ? 'light' : 'dark';
}
