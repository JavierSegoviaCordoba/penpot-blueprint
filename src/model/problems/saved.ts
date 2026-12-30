import { type Rule, whereIs } from './problem';

/** What another program wrote and this one cannot read. */
export const unreadable: Rule = {
  id: 'unreadable',
  group: 'Data that cannot be read',
  find: (file) => [
    ...file.faults.map(({ key, why, library }) => ({
      about: [library, key].filter(Boolean).join(' '),
      title: key,
      where: library,
      detail: why,
      layers: [],
    })),
    ...[...file.layers.values()].flatMap((layer) =>
      layer.read.faults.map(({ key, why }) => ({
        about: `${layer.name} ${key}`,
        title: `${layer.name}: ${key}`,
        where: whereIs(file, layer),
        detail: why,
        layers: [layer.id],
      })),
    ),
  ],
};
