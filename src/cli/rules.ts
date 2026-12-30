import type { File, Layer } from '../model/file';
import { type Fix, type Found, lineOf, type Rule, rules as all } from '../model/problems';
import type { Fault, Rule as CliRule } from './api';
import { opsOf } from './data';

/** The same rules as in the window. A file where nobody has used Blueprint has nothing to fix. */
export const rules: CliRule<File>[] = all.map((rule) => ({
  id: rule.id,
  summary: rule.group,
  find: (file) => (isUsed(file) ? rule.find(file).map((found) => faultOf(file, rule, found)) : []),
}));

const isUsed = (file: File) =>
  Object.keys(file.raw.data).length > 0 ||
  file.raw.layers.some((layer) => Object.keys(layer.data).length > 0);

const fixOf = ({ label, writes }: Fix) => ({ label, ops: opsOf(writes) });

function faultOf(file: File, { group }: Rule, found: Found): Fault {
  const { about, layers, autoFix, proposals } = found;
  const layer = file.layers.get(layers[0]);
  return {
    ...(layer && { layer: whereOf(file, layer) }),
    about,
    problem: [group, ...whatOf(found, layer)].join(': '),
    ...(autoFix && { autoFix: fixOf(autoFix) }),
    ...(proposals?.length && { proposals: proposals.map(fixOf) }),
  };
}

/** The layer and its screen are said already. */
function whatOf(found: Found, layer: Layer | undefined): string[] {
  const { about, title, detail = '' } = found;
  if (!layer || about) return [title, lineOf(found)].filter(Boolean);
  return [layer.kind === 'text' ? title : '', detail].filter(Boolean);
}

const whereOf = (file: File, { id, name, path, screen }: Layer) => ({
  id,
  name,
  path: [...path, name].join(' > '),
  page: file.boards.find((board) => board.id === screen)?.page ?? '',
});
