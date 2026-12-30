import {
  Accessibility,
  Calendar,
  Compass,
  Construction,
  PanelTop,
  Share2,
  PencilRuler,
  Smartphone,
  SquareStack,
} from 'lucide-react';
import { Field } from '../../controls/Field';
import { Row, Select } from '../../controls/Row';
import { Segments } from '../../controls/Segments';
import { CheckRow } from '../../controls/Switch';
import { isBoard, isComponent, isMain, isScreen, isText, type PartView } from '../part';

const systems = [
  { value: 'material', label: 'Material', help: 'On Android' },
  { value: 'apple', label: 'Apple', help: 'On iOS' },
] as const;

export const native: PartView = {
  part: 'native',
  name: 'Native component',
  icon: <Smartphone />,
  fits: isMain,
  group: 'is',
  start: () => ['material', 'apple'],
  summary: ({ native }) =>
    systems
      .filter(({ value }) => native?.includes(value))
      .map(({ label }) => label)
      .join(' · '),
  Panel: ({ data, set }) => {
    const native = data.native ?? [];
    return (
      <>
        <p className="help">
          The component of the system takes the place of this drawing. The drawing stays in the
          systems that are not marked, on the web and on a computer.
        </p>
        {systems.map(({ value, label, help }) => (
          <CheckRow
            key={value}
            label={label}
            help={help}
            on={native.includes(value)}
            onChange={(on) => {
              const next = on ? [...native, value] : native.filter((one) => one !== value);
              set('native', next.length ? next : null);
            }}
          />
        ))}
      </>
    );
  },
};

export const responsive: PartView = {
  part: 'responsive',
  name: 'Responsive',
  icon: <SquareStack />,
  fits: (layer) => isMain(layer) && layer.variants.length > 1,
  group: 'behaves',
  start: (layer) => ({ variant: layer.variants[0] }),
  summary: ({ responsive }) => responsive?.variant ?? '',
  Panel: ({ layer, data, set }) => (
    <>
      <p className="help">The variant that is this same component drawn for less room.</p>
      <Row label="Variant">
        <Select
          label="Variant"
          value={data.responsive?.variant ?? ''}
          options={layer.variants.map((value) => ({ value, label: value }))}
          onChange={(variant) => set('responsive', { variant })}
        />
      </Row>
    </>
  ),
};

const views = [
  { value: 'month', label: 'A month' },
  { value: 'week', label: 'A week' },
  { value: 'months', label: 'The months of a year' },
  { value: 'year', label: 'All the months, one after another' },
] as const;

export const calendar: PartView = {
  part: 'calendar',
  name: 'Calendar',
  icon: <Calendar />,
  fits: (layer) => isComponent(layer) || isBoard(layer),
  group: 'is',
  start: () => ({ view: 'month' }),
  summary: ({ calendar }) => views.find(({ value }) => value === calendar?.view)?.label ?? '',
  Panel: ({ data, set }) => (
    <>
      <p className="help">The app puts the real days. The ones of the design are samples.</p>
      <Row label="It shows">
        <Select
          label="It shows"
          value={data.calendar?.view ?? 'month'}
          options={[...views]}
          onChange={(view) => set('calendar', { view })}
        />
      </Row>
    </>
  ),
};

/** The name of a layer as words, as `Previous day` for `previous-day`. */
const wordsOf = (name: string) => {
  const words = name
    .split('/')
    .at(-1)!
    .replaceAll(/[-_\s]+/g, ' ')
    .trim()
    .toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

export const accessibleName: PartView = {
  part: 'accessibleName',
  name: 'Name for screen readers',
  icon: <Accessibility />,
  fits: (layer) => !isText(layer) && !isScreen(layer),
  group: 'is',
  start: (layer) => wordsOf(layer.name) || 'Button',
  summary: ({ accessibleName }) => accessibleName ?? '',
  Panel: ({ data, set }) => (
    <>
      <p className="help">
        What it is for who can't see it, as Previous day for an arrow. What has words already says
        it with them.
      </p>
      <Row label="Name">
        <Field
          label="Name for screen readers"
          value={data.accessibleName ?? ''}
          onSave={(words) => words.trim() && set('accessibleName', words.trim())}
        />
      </Row>
    </>
  ),
};

export const custom: PartView = {
  part: 'custom',
  name: 'Made by hand',
  icon: <PencilRuler />,
  fits: (layer) => layer.picture || isBoard(layer),
  group: 'is',
  start: (layer) => ({ name: layer.name }),
  summary: ({ custom }) => custom?.name ?? '',
  Panel: ({ data, set }) => (
    <>
      <p className="help">
        Somebody writes its code, as a map or a QR code. The drawing says where it is and its size.
      </p>
      <Row label="Name">
        <Field
          label="Name of what is made by hand"
          value={data.custom?.name ?? ''}
          onSave={(name) => set('custom', { name })}
        />
      </Row>
    </>
  ),
};

export const navigation: PartView = {
  part: 'navigation',
  name: 'Navigation',
  icon: <Compass />,
  fits: isBoard,
  group: 'is',
  start: () => true,
  summary: () => '',
  Panel: () => (
    <p className="help">
      A menu or a bar of tabs: it stays in its place when the screen changes, also in the ones that
      are under construction.
    </p>
  ),
};

export const shared: PartView = {
  part: 'shared',
  name: 'Shared data',
  icon: <Share2 />,
  fits: isMain,
  group: 'is',
  start: () => true,
  summary: () => '',
  Panel: () => (
    <p className="help">
      The header or the menu of the app: it gets its data once, and every screen shows the same.
    </p>
  ),
};

export const notice: PartView = {
  part: 'notice',
  name: 'Under construction notice',
  icon: <Construction />,
  fits: isMain,
  group: 'is',
  start: () => 'underConstruction',
  summary: () => '',
  Panel: () => (
    <p className="help">
      The screens under construction show it in the place of what is not made yet. Only one
      component of the project is it.
    </p>
  ),
};

const bars = [
  { value: 'status', label: 'Status, above' },
  { value: 'navigation', label: 'Navigation, below' },
  { value: 'pinned', label: 'Pinned bar' },
] as const;

export const systemBar: PartView = {
  part: 'systemBar',
  name: 'System bar',
  icon: <PanelTop />,
  fits: isBoard,
  group: 'is',
  start: () => 'status',
  summary: ({ systemBar }) => bars.find(({ value }) => value === systemBar)?.label ?? '',
  Panel: ({ data, set }) => (
    <>
      <p className="help">
        The app leaves its room free: for a bar of the phone, or for one of the app that stays over
        what scrolls.
      </p>
      <Segments
        value={data.systemBar ?? undefined}
        options={[...bars]}
        onChange={(value) => set('systemBar', value)}
      />
    </>
  ),
};
