import { AppWindow } from 'lucide-react';
import type { ScreenData } from '../../../format';
import { screenOf } from '../../../model/screens';
import { useOpened } from '../../context';
import { Field } from '../../controls/Field';
import { Row, Select } from '../../controls/Row';
import { Segments } from '../../controls/Segments';
import { SwitchRow } from '../../controls/Switch';
import { isScreen, type PanelProps, type PartView } from '../part';

const sizes = [
  { value: 'narrow', label: 'Narrow' },
  { value: 'wide', label: 'Wide' },
  { value: 'both', label: 'Both' },
] as const;
const opens: Record<ScreenData['opens'], string> = {
  page: 'As a page',
  dialog: 'As a dialog',
  sheet: 'As a sheet, from below',
  panel: 'As a side panel',
  menu: 'As a menu, next to its button',
};

function ScreenPanel({ layer, set }: PanelProps) {
  const screen = screenOf(useOpened().file, layer);
  const change = (next: Partial<ScreenData>) => {
    const all = Object.entries({ ...screen, ...next }).filter(([, value]) => value);
    set('screen', Object.fromEntries(all) as ScreenData);
  };
  return (
    <>
      <Row label="Name">
        <Field
          label="Name of the screen"
          value={screen.name}
          onSave={(name) => change({ name: name || layer.name })}
        />
      </Row>
      <Row label="Window">
        <Segments value={screen.size} options={[...sizes]} onChange={(size) => change({ size })} />
      </Row>
      <Row label="Opens">
        <Select
          label="Opens"
          value={screen.opens}
          options={Object.entries(opens).map(([value, label]) => ({
            value: value as ScreenData['opens'],
            label,
          }))}
          onChange={(value) => change({ opens: value })}
        />
      </Row>
      <Row label="Title">
        <Field
          label="Title"
          placeholder="The name of its window"
          value={screen.title ?? ''}
          onSave={(title) => change({ title })}
        />
      </Row>
      <Row label="State">
        <Field
          label="State"
          placeholder="Empty, Failed… if it is one"
          value={screen.state ?? ''}
          onSave={(state) => change({ state })}
        />
      </Row>
      <SwitchRow
        label="Opened from outside"
        help="A link of an email, a notification…"
        on={!!screen.outside}
        onChange={(on) => change({ outside: on || undefined })}
      />
      <SwitchRow
        label="Under construction"
        help="Only its navigation and a notice are made"
        on={!!screen.underConstruction}
        onChange={(on) => change({ underConstruction: on || undefined })}
      />
    </>
  );
}

export const screen: PartView = {
  part: 'screen',
  name: 'Screen',
  icon: <AppWindow />,
  fits: isScreen,
  startsOpen: true,
  Panel: ScreenPanel,
  summary: (_, layer, file) => {
    const { name, state, size } = screenOf(file, layer);
    return [name, state, sizes.find((one) => one.value === size)?.label]
      .filter(Boolean)
      .join(' · ');
  },
};
