import { AppWindow, CircleHelp, ExternalLink, MousePointerClick, Zap } from 'lucide-react';
import type { Click } from '../../../format';
import { Field } from '../../controls/Field';
import { Segments } from '../../controls/Segments';
import { ScreenPicker } from '../../shared/ScreenPicker';
import { isScreen, isText, type PanelProps, type PartView } from '../part';

const empty: Record<Click['kind'], Click> = {
  screen: { kind: 'screen', id: '', name: '' },
  action: { kind: 'action', description: '' },
  link: { kind: 'link', url: '' },
  undecided: { kind: 'undecided' },
};
const kinds = [
  { value: 'screen', label: 'Screen', icon: <AppWindow /> },
  { value: 'action', label: 'Action', icon: <Zap /> },
  { value: 'link', label: 'Web', icon: <ExternalLink /> },
  { value: 'undecided', label: 'Later', icon: <CircleHelp /> },
] as const;

function ClickPanel({ layer, data, set }: PanelProps) {
  const click = data.click ?? empty.undecided;
  return (
    <>
      <Segments
        value={click.kind}
        options={[...kinds]}
        onChange={(kind) => set('click', empty[kind])}
      />
      {click.kind === 'screen' && (
        <ScreenPicker
          key={click.id}
          except={layer.screen}
          value={click.id}
          onPick={({ id, name }) => set('click', { kind: 'screen', id, name })}
        />
      )}
      {click.kind === 'action' && (
        <Field
          lines={3}
          label="What it does"
          placeholder="Saves the changes and goes back"
          value={click.description}
          onSave={(description) => set('click', { kind: 'action', description })}
        />
      )}
      {click.kind === 'link' && (
        <Field
          label="Address"
          placeholder="https://example.com/help"
          value={click.url}
          onSave={(url) => set('click', { kind: 'link', url })}
        />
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
      default:
        return 'Later';
    }
  },
};
