import { MousePointerClick } from 'lucide-react';
import { type Click, type Role, roles } from '../../../format';
import { Field } from '../../controls/Field';
import { Row, Select } from '../../controls/Row';
import { Segments } from '../../controls/Segments';
import { ScreenPicker } from '../../shared/ScreenPicker';
import { Missing, Outside } from './destinations';
import { isScreen, isText, type PanelProps, type PartView } from '../part';

const empty: Record<Click['kind'], Click> = {
  screen: { kind: 'screen', id: '', name: '' },
  action: { kind: 'action', description: '' },
  link: { kind: 'link', url: '' },
  outside: { kind: 'outside', name: '' },
  missing: { kind: 'missing' },
  undecided: { kind: 'undecided' },
};
const kinds: Record<Click['kind'], string> = {
  screen: 'Goes to a screen',
  action: 'Does something in the app',
  link: 'Opens a web',
  outside: 'Leaves the app',
  missing: 'Goes to a screen not drawn yet',
  undecided: 'To decide later',
};

const roleNames: Record<Role, string> = {
  button: 'Button',
  tab: 'Tab',
  checkbox: 'Checkbox',
  radio: 'Radio',
  switch: 'Switch',
};

function ClickPanel({ layer, data, set }: PanelProps) {
  const click = data.click ?? empty.undecided;
  const role = click.as ?? 'button';
  const as = click.as && { as: click.as };
  return (
    <>
      <Segments
        value={role}
        options={roles.map((value) => ({ value, label: roleNames[value] }))}
        onChange={(next) => set('click', { ...click, as: next === 'button' ? undefined : next })}
      />
      <Row label="The click">
        <Select
          label="What the click does"
          value={click.kind}
          options={Object.entries(kinds).map(([value, label]) => ({
            value: value as Click['kind'],
            label,
          }))}
          onChange={(kind) => set('click', { ...empty[kind], ...as })}
        />
      </Row>
      {click.kind === 'screen' && (
        <ScreenPicker
          key={click.id}
          except={layer.screen}
          value={click.id}
          onPick={({ id, name, file }) =>
            set('click', { kind: 'screen', id, name, ...(file && { file }), ...as })
          }
        />
      )}
      {click.kind === 'action' && (
        <Field
          lines={3}
          label="What it does"
          placeholder="Saves the changes and goes back"
          value={click.description}
          onSave={(description) => set('click', { kind: 'action', description, ...as })}
        />
      )}
      {click.kind === 'link' && (
        <Field
          label="Address"
          placeholder="https://example.com/help"
          value={click.url}
          onSave={(url) => set('click', { kind: 'link', url, ...as })}
        />
      )}
      {click.kind === 'outside' && (
        <Outside click={click} screen={layer.screen} set={(next) => set('click', next)} />
      )}
      {click.kind === 'missing' && (
        <Missing click={click} screen={layer.screen} set={(next) => set('click', next)} />
      )}
      {click.kind === 'undecided' && (
        <p className="help">It stays in “To fix” until somebody says what it does.</p>
      )}
    </>
  );
}

export const click: PartView = {
  part: 'click',
  name: 'Clickable',
  icon: <MousePointerClick />,
  fits: (layer) => !isText(layer) && !isScreen(layer),
  group: 'behaves',
  start: () => empty.undecided,
  startsOpen: true,
  Panel: ClickPanel,
  summary: ({ click }) => {
    switch (click?.kind) {
      case 'screen':
        return click.name ? `Goes to ${click.name}` : 'Where to?';
      case 'action':
        return click.description || 'Does what?';
      case 'link':
        return click.url || 'Which web?';
      case 'outside':
        return click.name ? `Leaves to ${click.name}` : 'Leaves to where?';
      case 'missing':
        return click.name ? `${click.name}, not drawn yet` : 'A screen not drawn yet';
      default:
        return 'Later';
    }
  },
};
