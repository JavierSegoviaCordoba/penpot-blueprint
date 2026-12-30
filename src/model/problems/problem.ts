import type { Write } from '../../bridge/messages';
import type { Part } from '../../format';
import { boardOf, type File, type Layer, seenOf } from '../file';

export interface Fix {
  label: string;
  writes: Write[];
}

/** What a rule finds. */
export interface Found {
  /** What it is about, when it is not one layer: a key, a language… */
  about?: string;
  title: string;
  /** The screen or the component that has it. */
  where?: string;
  /** What else is known of it. */
  detail?: string;
  layers: string[];
  /** The only right answer: it can be written without asking, and nothing is lost. */
  autoFix?: Fix;
  /** Several answers can be right, or something is lost: a person chooses. */
  proposals?: Fix[];
}

/** Something that whoever builds the app would have to guess. */
export interface Problem extends Found {
  id: string;
  rule: string;
  group: string;
}

export interface Rule {
  id: string;
  /** What it finds, as the title of a list. */
  group: string;
  find(file: File): Found[];
}

/** The layers of the screens. What a component lacks is asked in the screens that use it. */
export const onScreens = (file: File): Layer[] =>
  [...file.layers.values()].filter((layer) => layer.screen);

export const whereIs = (file: File, layer: Layer) =>
  boardOf(file, layer)?.name ?? layer.component ?? '';

/** A rule that looks at the layers of the screens one by one. */
export const eachLayer = (
  id: string,
  group: string,
  look: (file: File, layer: Layer) => Partial<Found> | undefined,
): Rule => ({
  id,
  group,
  find: (file) =>
    onScreens(file).flatMap((layer) => {
      const found = look(file, layer);
      return found ? [{ ...aboutLayer(file, layer), ...found }] : [];
    }),
});

/** The layers that say that part by themselves, and not because of their component. */
export const sayersOf = (file: File, part: Part): Layer[] =>
  [...file.layers.values()].filter((layer) => {
    const { data, own } = seenOf(file, layer);
    return !layer.aside && own.has(part) && data[part] != null;
  });

/** Where it is and what is known of it, in one line. */
export const lineOf = ({ where, detail }: Found) => [where, detail].filter(Boolean).join(': ');

export const aboutLayer = (file: File, layer: Layer): Found => ({
  title: layer.kind === 'text' ? `“${layer.words}”` : layer.name,
  where: whereIs(file, layer),
  layers: [layer.id],
});

/** A hidden piece of a copy is as its component says: nothing is asked of what is not seen. */
export const isAsked = ({ hidden, origins }: Layer) => !hidden || !origins.length;

export const dataOf = (file: File, layer: Layer) => seenOf(file, layer).data;
