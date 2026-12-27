import type { Text } from '@penpot/plugin-types';
import type { RawBox } from '../bridge/messages';

/** The one that Penpot draws a text with if nobody has said another. */
const usualLineHeight = 1.2;

const grows: Record<Text['growType'], RawBox['grows']> = {
  'auto-width': 'width',
  'auto-height': 'height',
  fixed: 'no',
};

/** Penpot does not say how many lines a text has: its height does. */
export function boxOf({ growType, height, fontSize, lineHeight }: Text): RawBox {
  const line = Number(fontSize) * (Number(lineHeight) || usualLineHeight);
  return {
    grows: grows[growType],
    lines: line > 0 ? Math.max(1, Math.round(height / line)) : null,
  };
}
