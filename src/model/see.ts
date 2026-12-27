import type { LayerData, Part } from '../format';
import type { Layer, Origin } from './file';

export interface Seen {
  /** What the layer is, with what comes from its component. */
  data: LayerData;
  /** What it would be if nobody had said anything of it. */
  inherited: LayerData;
  /** The parts that somebody said of this layer, and not of its component. */
  own: Set<Part>;
}

/** What a layer is: what is said of it, over what is said of the layers that it follows. */
export function see(layer: Layer, origins: Map<string, Origin>): Seen {
  const inherited: LayerData = {};
  for (const [at, id] of [...layer.origins.entries()].reverse()) {
    const origin = origins.get(id);
    if (!origin) continue;
    const said = ownOf(origin, layer.origins.slice(at + 1));
    Object.assign(inherited, origin.words === layer.words ? said : withOtherWords(said));
  }
  const said = ownOf(layer, layer.origins);
  return {
    data: { ...inherited, ...said },
    inherited,
    own: new Set(Object.keys(said) as Part[]),
  };
}

/** Penpot copies the data of a layer to its copies: what was written for the original is not its own. */
function ownOf({ read }: Pick<Layer, 'read'>, origins: string[]): LayerData {
  const own = Object.entries(read.data).filter(
    ([part]) => !origins.includes(read.writtenFor[part as Part]!),
  );
  return Object.fromEntries(own);
}

/** A copy that says other words is as fixed as its component, but it needs its own string. */
function withOtherWords(data: LayerData): LayerData {
  if (data.text?.kind !== 'fixed') return data;
  const { chosen } = data.text;
  return { ...data, text: { kind: 'fixed', key: '', ...(chosen && { chosen }) } };
}
