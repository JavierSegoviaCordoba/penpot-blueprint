import type { Part } from '../../format';
import type { PartView } from './part';
import { click } from './parts/click';
import { calendar, custom, native, navigation, responsive, systemBar } from './parts/component';
import { field, keyboard } from './parts/fields';
import { list, scroll } from './parts/lists';
import { description, effects, picture } from './parts/look';
import { room } from './parts/room';
import { screen } from './parts/screen';
import { text } from './parts/text';

/** Every row that a layer can have, in their order. A new feature is one more here, never a new tab. */
export const parts: PartView[] = [
  text,
  screen,
  click,
  picture,
  list,
  scroll,
  room,
  field,
  keyboard,
  effects,
  native,
  responsive,
  calendar,
  navigation,
  systemBar,
  custom,
  description,
];
export const partView = (part: Part) => parts.find((view) => view.part === part)!;
