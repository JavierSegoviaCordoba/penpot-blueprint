import { type Rule, whereIs } from './problem';

/** What another program wrote and this one cannot read. */
export const unreadable: Rule = (file) => [
  ...file.faults.map(({ key, why }) => ({
    id: `unreadable ${key}`,
    group: 'Data that cannot be read',
    title: key,
    detail: why,
    layers: [],
    fixes: [],
  })),
  ...[...file.layers.values()].flatMap((layer) =>
    layer.read.faults.map(({ key, why }) => ({
      id: `unreadable ${key} ${layer.id}`,
      group: 'Data that cannot be read',
      title: `${layer.name}: ${key}`,
      detail: [whereIs(file, layer), why].filter(Boolean).join(': '),
      layers: [layer.id],
      fixes: [],
    })),
  ),
];
