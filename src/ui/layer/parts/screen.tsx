import { AppWindow } from 'lucide-react';
import type { ScreenData } from '../../../format';
import { openersOf } from '../../../model/names';
import { screenOf } from '../../../model/screens';
import { useOpened } from '../../context';
import { Field } from '../../controls/Field';
import { Row, Select } from '../../controls/Row';
import { Segments } from '../../controls/Segments';
import { SwitchRow } from '../../controls/Switch';
import { NamePicker } from '../../shared/NamePicker';
import { StatePicker, States } from '../States';
import { isScreen, type PanelProps, type PartView } from '../part';

const sizes = [
  { value: 'narrow', label: 'Narrow' },
  { value: 'wide', label: 'Wide' },
  { value: 'both', label: 'Both' },
] as const;
const kinds = [
  { value: 'screen', label: 'It is a screen' },
  { value: 'not', label: 'It is not' },
] as const;
const opens: Record<ScreenData['opens'], string> = {
  page: 'As a page',
  dialog: 'As a dialog',
  sheet: 'As a sheet, from below',
  panel: 'As a side panel',
  drawer: 'As a drawer, from the start side',
  menu: 'As a menu, next to its button',
};

/** What a board is has to be said: nothing is made of one that nobody has decided. */
function ScreenPanel(props: PanelProps) {
  const { layer, data, set } = props;
  const { file } = useOpened();
  if (data.screen === undefined) {
    return (
      <>
        <p className="help">Icons, notes and drafts are not screens: nothing is made of them.</p>
        <Segments
          value={undefined}
          options={[...kinds]}
          onChange={(kind) => set('screen', kind === 'screen' ? screenOf(file, layer) : null)}
        />
      </>
    );
  }
  const isNot = data.screen === null;
  return (
    <>
      <SwitchRow
        label="Not a screen"
        help="Icons, notes… Nothing is made of this board"
        on={isNot}
        onChange={(on) => set('screen', on ? null : screenOf(file, layer))}
      />
      {!isNot && <ScreenRows {...props} />}
    </>
  );
}

function ScreenRows({ layer, set }: PanelProps) {
  const { file } = useOpened();
  const screen = screenOf(file, layer);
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
        <StatePicker value={screen.state ?? ''} onPick={(state) => change({ state })} />
      </Row>
      <States layer={layer} />
      <SwitchRow
        label="Opened from outside"
        help="A link of an email, a notification…"
        on={!!screen.outside}
        onChange={(on) => change({ outside: on || undefined })}
      />
      {screen.outside && (
        <Row label="By">
          <NamePicker
            label="What opens it"
            none="Nobody has said it"
            value={screen.outside === true ? '' : screen.outside}
            names={openersOf(file).map((value) => ({ value }))}
            onPick={(name) => change({ outside: name || true })}
          />
        </Row>
      )}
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
  summary: (data, layer, file) => {
    if (data.screen === undefined) return 'Is it a screen?';
    if (data.screen === null) return 'Not a screen';
    const { name, state, size } = screenOf(file, layer);
    return [name, state, sizes.find((one) => one.value === size)?.label]
      .filter(Boolean)
      .join(' · ');
  },
};
