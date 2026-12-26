import type { Write } from '../../bridge/messages';
import { boardOf, type File, type Layer, seenOf } from '../file';

export interface Fix {
  label: string;
  writes: Write[];
}

/** Something that whoever builds the app would have to guess. */
export interface Problem {
  id: string;
  group: string;
  title: string;
  detail: string;
  layers: string[];
  fixes: Fix[];
}

export type Rule = (file: File) => Problem[];

/** The layers of the screens. What a component lacks is asked in the screens that use it. */
export const onScreens = (file: File): Layer[] =>
  [...file.layers.values()].filter((layer) => layer.screen);

export const whereIs = (file: File, layer: Layer) =>
  boardOf(file, layer)?.name ?? layer.component ?? '';

/** A rule that looks at the layers of the screens one by one. */
export const eachLayer =
  (group: string, look: (file: File, layer: Layer) => Partial<Problem> | undefined): Rule =>
  (file) =>
    onScreens(file).flatMap((layer) => {
      const found = look(file, layer);
      if (!found) return [];
      return {
        id: `${group} ${layer.id}`,
        group,
        title: layer.kind === 'text' ? `“${layer.words}”` : layer.name,
        detail: whereIs(file, layer),
        layers: [layer.id],
        fixes: [],
        ...found,
      };
    });

export const dataOf = (file: File, layer: Layer) => seenOf(file, layer).data;
