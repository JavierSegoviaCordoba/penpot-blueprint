import { dataOf, onScreens, type Rule, whereIs } from './problem';

export const severalStarts: Rule = {
  id: 'several-starts',
  group: 'The focus starts in several places',
  find: (file) => {
    const starts = onScreens(file).filter((layer) => dataOf(file, layer).keyboard?.startsHere);
    return [...Map.groupBy(starts, (layer) => layer.screen).values()]
      .filter((layers) => layers.length > 1)
      .map((layers) => ({
        title: whereIs(file, layers[0]),
        detail: layers.map((layer) => layer.name).join(', '),
        layers: layers.map((layer) => layer.id),
      }));
  },
};
