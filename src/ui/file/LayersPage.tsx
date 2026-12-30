import { ChevronRight } from 'lucide-react';
import type { Part } from '../../format';
import { togetherWith } from '../../model/component';
import { boardOf, type File, type Layer, seenOf } from '../../model/file';
import { goTo } from '../bridge';
import { useOpened, useTab } from '../context';
import { partView } from '../layer/parts';

/** What is of a component is said once, there. Where a click goes is of each one of its copies. */
const ofComponents: Part[] = [
  'native',
  'responsive',
  'variants',
  'progress',
  'calendar',
  'navigation',
  'shared',
  'systemBar',
  'custom',
];

/** The layers that have some of those parts: the ones of the screens, and the components. */
export const layersWith = (file: File, parts: Part[]): Layer[] =>
  [...file.layers.values()].filter((layer) => {
    if (layer.aside) return false;
    const { data, own } = seenOf(file, layer);
    return parts.some((part) => {
      const every = layer.screen && !ofComponents.includes(part);
      if (part === 'variants' && !isFirst(file, layer)) return false;
      return data[part] != null && (every || own.has(part));
    });
  });

/** All the variants of a component say it, and one is enough here. */
const isFirst = (file: File, layer: Layer) =>
  togetherWith(file, layer).find((one) => seenOf(file, one).data.variants) === layer;

export function LayersPage({ parts }: { parts: Part[] }) {
  const { file } = useOpened();
  const setTab = useTab();
  const layers = layersWith(file, parts);
  if (!layers.length) return <p className="empty">No layer has it.</p>;
  const groups = Map.groupBy(layers, (layer) => boardOf(file, layer)?.name ?? 'Components');
  const open = (layer: Layer) => {
    goTo(layer.id);
    setTab('layer');
  };
  return [...groups].map(([screen, list]) => (
    <section key={screen}>
      <h2>{screen}</h2>
      {list.map((layer) => (
        <button className="line" key={layer.id} onClick={() => open(layer)}>
          <b>{layer.name}</b>
          <span className="gap" />
          <small>{summaryOf(file, layer, parts)}</small>
          <ChevronRight />
        </button>
      ))}
    </section>
  ));
}

function summaryOf(file: File, layer: Layer, parts: Part[]): string {
  const { data } = seenOf(file, layer);
  const views = parts.filter((part) => data[part] != null).map(partView);
  return views
    .map(({ name, summary }) => {
      const says = summary(data, layer, file);
      return parts.length > 2 ? [name, says].filter(Boolean).join(': ') : says;
    })
    .join(' · ');
}
