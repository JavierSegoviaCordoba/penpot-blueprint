import type { Token } from '../bridge/messages';

const types = ['color', 'typography', 'fontWeights', 'number'] as const;

/** The tokens that something in Blueprint can have, with their value in the themes that are on. */
export function tokensOf(): Token[] {
  const tokens = new Map<string, Token>();
  for (const set of penpot.library.local.tokens.sets) {
    if (!set.active) continue;
    for (const token of set.tokens) {
      const type = types.find((name) => name === token.type);
      if (type) tokens.set(token.name, { name: token.name, type, value: valueOf(token) });
    }
  }
  return [...tokens.values()].sort((a, b) => a.name.localeCompare(b.name));
}

const valueOf = (token: { resolvedValueString: string | undefined; value: unknown }) =>
  token.resolvedValueString ??
  (typeof token.value === 'string' ? token.value : JSON.stringify(token.value));

/** The themes that are on: with other ones, every token can have another value. */
export const activeThemes = () =>
  penpot.library.local.tokens.themes
    .filter((theme) => theme.active)
    .map((theme) => theme.id)
    .join();
