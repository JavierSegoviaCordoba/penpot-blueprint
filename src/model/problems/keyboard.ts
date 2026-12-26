import { dataOf, onScreens, type Rule, whereIs } from './problem';

export const severalStarts: Rule = (file) => {
  const starts = onScreens(file).filter((layer) => dataOf(file, layer).keyboard?.startsHere);
  return [...Map.groupBy(starts, (layer) => layer.screen)]
    .filter(([, layers]) => layers.length > 1)
    .map(([screen, layers]) => ({
      id: `starts ${screen}`,
      group: 'The focus starts in several places',
      title: whereIs(file, layers[0]),
      detail: layers.map((layer) => layer.name).join(', '),
      layers: layers.map((layer) => layer.id),
      fixes: [],
    }));
};
