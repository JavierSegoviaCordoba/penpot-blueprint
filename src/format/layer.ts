import { z } from 'zod';
import { Click } from './click';
import { Calendar, Custom, Native, Notice, Responsive, SystemBar, Variants } from './component';
import { FieldData, Keyboard } from './field';
import { Effects, List, Picture, Progress, Scroll } from './look';
import { ScreenData } from './screen';
import { Room, TextData } from './text';

/**
 * Everything that a layer can say of itself.
 *
 * A copy has only what is different from its component: a part that is missing is the one of the
 * component, and `null` takes it away.
 */
export const partSchemas = {
  text: TextData,
  room: Room,
  click: Click,
  list: List,
  scroll: Scroll,
  screen: ScreenData,
  field: FieldData,
  keyboard: Keyboard,
  effects: Effects,
  progress: Progress,
  picture: Picture,
  native: Native,
  calendar: Calendar,
  custom: Custom,
  navigation: z.literal(true),
  /** The app gives its data once, and every screen that has it shows the same. */
  shared: z.literal(true),
  notice: Notice,
  systemBar: SystemBar,
  responsive: Responsive,
  variants: Variants,
  accessibleName: z.string().trim().min(1),
  description: z.string(),
} as const;

export type Part = keyof typeof partSchemas;
export type PartValue<P extends Part> = z.infer<(typeof partSchemas)[P]>;
export type LayerData = { [P in Part]?: PartValue<P> | null };

export const partNames = Object.keys(partSchemas) as Part[];
export const isPart = (key: string): key is Part => key in partSchemas;

export const LayerSchema = z.strictObject(
  Object.fromEntries(partNames.map((part) => [part, partSchemas[part].nullable().optional()])),
);
