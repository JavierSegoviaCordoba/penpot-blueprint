import { ToggleRight } from 'lucide-react';
import type { Variants } from '../../../format';
import { propertiesOf } from '../../../model/variants';
import { CheckRow } from '../../controls/Switch';
import { OnePicker } from '../../shared/OnePicker';
import { isMain, type PanelProps, type PartView } from '../part';

const states = [
  { key: 'selected', label: 'Chosen' },
  { key: 'disabled', label: "Can't be used" },
] as const;

function VariantsPanel({ layer, data, set }: PanelProps) {
  const variants = data.variants ?? {};
  const change = (next: Variants) => set('variants', { ...variants, ...next });
  return (
    <>
      <p className="help">
        The variants that draw it when it is chosen, and when it can't be used. It is said of all
        its variants at once.
      </p>
      {states.map(({ key, label }) => (
        <OnePicker
          key={key}
          label={label}
          none="No variant"
          value={variants[key]}
          all={layer.variants}
          onPick={(variant) => change({ [key]: variant })}
        />
      ))}
      <ChosenByApp
        properties={propertiesOf(layer.variants)}
        chosen={variants.chosenByApp ?? []}
        onChange={(chosenByApp) => change({ chosenByApp })}
      />
    </>
  );
}

/** The properties of the component, and the ones that it had when somebody marked them. */
function ChosenByApp({
  properties,
  chosen,
  onChange,
}: {
  properties: Map<string, string[]>;
  chosen: string[];
  onChange: (chosen: string[] | undefined) => void;
}) {
  const names = [...new Set([...properties.keys(), ...chosen])];
  const mark = (name: string, on: boolean) => {
    const next = names.filter((one) => (one === name ? on : chosen.includes(one)));
    onChange(next.length ? next : undefined);
  };
  return (
    <>
      <p className="help">What the app can change in each copy. The rest stays as in the design.</p>
      {names.map((name) => (
        <CheckRow
          key={name}
          label={name}
          help={properties.get(name)?.join(', ') ?? 'The component does not have it any more'}
          on={chosen.includes(name)}
          onChange={(on) => mark(name, on)}
        />
      ))}
    </>
  );
}

export const variants: PartView = {
  part: 'variants',
  name: 'Variants',
  icon: <ToggleRight />,
  fits: (layer) => isMain(layer) && layer.variants.length > 1,
  group: 'behaves',
  start: () => ({}),
  summary: ({ variants }) => {
    const { chosenByApp, ...drawn } = variants ?? {};
    return [
      ...states.map(({ key, label }) => drawn[key] && `${label}: ${drawn[key]}`),
      chosenByApp && `The app changes ${chosenByApp.join(', ')}`,
    ]
      .filter(Boolean)
      .join(' · ');
  },
  Panel: VariantsPanel,
};
