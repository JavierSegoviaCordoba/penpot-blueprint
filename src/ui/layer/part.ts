import type { ComponentType, ReactNode } from 'react';
import type { LayerData, Part } from '../../format';
import type { File, Layer } from '../../model/file';

export interface PanelProps {
  layer: Layer;
  data: LayerData;
  set: <P extends Part>(part: P, value: LayerData[P]) => void;
}

/** What a layer is, or how it behaves. */
export type Group = 'is' | 'behaves';

/** A row of the window: something that a layer can say of itself. */
export interface PartView {
  part: Part;
  name: string;
  icon: ReactNode;
  /** The layers that can have it. */
  fits: (layer: Layer) => boolean;
  /** What it says when it is closed. */
  summary: (data: LayerData, layer: Layer, file: File) => string;
  Panel: ComponentType<PanelProps>;
  /** Where it is in the menu that adds it. */
  group?: Group;
  /** What it has on adding it. The rows without it are always there. */
  start?: (layer: Layer) => LayerData[Part];
  startsOpen?: boolean;
}

export const isText = (layer: Layer) => layer.kind === 'text';
export const isBoard = (layer: Layer) => layer.kind === 'board';
export const isScreen = (layer: Layer) => layer.id === layer.screen;
/** The layer that is a component, and not one of its copies. */
export const isMain = (layer: Layer) => layer.root && !layer.origins.length;
export const isComponent = (layer: Layer) => layer.root;
