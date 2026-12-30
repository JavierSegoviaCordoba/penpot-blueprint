import {
  AppWindow,
  Braces,
  Component,
  Languages,
  List,
  MousePointerClick,
  TextCursorInput,
  TriangleAlert,
  Type,
} from 'lucide-react';
import type { ComponentType, ReactNode } from 'react';
import type { Part } from '../../format';
import { documentOf } from '../../model/document';
import type { Opened } from '../context';
import { useOpened } from '../context';
import { Json } from '../shared/Json';
import { FixPage } from './FixPage';
import { LanguagesPage } from './LanguagesPage';
import { LayersPage, layersWith } from './LayersPage';
import { ScreensPage } from './ScreensPage';
import { TextsPage } from './TextsPage';

export interface Page {
  id: string;
  name: string;
  icon: ReactNode;
  /** What the menu says of it. */
  value: (opened: Opened) => ReactNode;
  View: ComponentType<{ onOpen: (id: string) => void }>;
}

/** A page with all the layers that have some of those parts. */
const layersPage = (id: string, name: string, icon: ReactNode, ...of: Part[]): Page => ({
  id,
  name,
  icon,
  value: ({ file }) => layersWith(file, of).length,
  View: () => <LayersPage parts={of} />,
});

export const pages: Page[] = [
  {
    id: 'fix',
    name: 'To fix',
    icon: <TriangleAlert />,
    value: ({ problems }) => problems.length,
    View: FixPage,
  },
  {
    id: 'texts',
    name: 'Texts',
    icon: <Type />,
    value: ({ file }) => Object.keys(file.strings).length,
    View: TextsPage,
  },
  {
    id: 'languages',
    name: 'Languages',
    icon: <Languages />,
    value: ({ file }) => file.languages.join(' · '),
    View: LanguagesPage,
  },
  {
    id: 'screens',
    name: 'Screens',
    icon: <AppWindow />,
    value: ({ file }) => file.boards.length,
    View: ScreensPage,
  },
  layersPage('clicks', 'Clicks', <MousePointerClick />, 'click'),
  layersPage('fields', 'Fields', <TextCursorInput />, 'field', 'keyboard'),
  layersPage('lists', 'Lists', <List />, 'list'),
  layersPage(
    'components',
    'Special components',
    <Component />,
    'native',
    'responsive',
    'variants',
    'progress',
    'calendar',
    'navigation',
    'shared',
    'notice',
    'systemBar',
    'custom',
  ),
  {
    id: 'json',
    name: 'JSON',
    icon: <Braces />,
    value: () => '',
    View: () => <Json value={documentOf(useOpened().file)} />,
  },
];
