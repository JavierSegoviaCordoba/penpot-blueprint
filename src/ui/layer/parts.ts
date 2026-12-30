import type { Part } from '../../format';
import type { PartView } from './part';
import { click } from './parts/click';
import {
  accessibleName,
  calendar,
  custom,
  native,
  navigation,
  notice,
  responsive,
  shared,
  systemBar,
} from './parts/component';
import { field } from './parts/fields';
import { keyboard } from './parts/keyboard';
import { list, scroll } from './parts/lists';
import { effects, picture } from './parts/look';
import { progress } from './parts/progress';
import { room } from './parts/room';
import { screen } from './parts/screen';
import { text } from './parts/text';
import { variants } from './parts/variants';

/** Every row that a layer can have, in their order. A new feature is one more here, never a new tab. */
export const parts: PartView[] = [
  text,
  screen,
  click,
  accessibleName,
  picture,
  list,
  scroll,
  room,
  field,
  keyboard,
  effects,
  progress,
  native,
  responsive,
  variants,
  calendar,
  navigation,
  shared,
  notice,
  systemBar,
  custom,
];
export const partView = (part: Part) => parts.find((view) => view.part === part)!;
