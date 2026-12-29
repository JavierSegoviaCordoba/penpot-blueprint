import { Image, Sparkles } from 'lucide-react';
import type { Effects } from '../../../format';
import type { Layer } from '../../../model/file';
import { Field } from '../../controls/Field';
import { Row, Select } from '../../controls/Row';
import { Segments } from '../../controls/Segments';
import { SwitchRow } from '../../controls/Switch';
import { isMain, isScreen, isText, type PartView } from '../part';

export const picture: PartView = {
  part: 'picture',
  name: 'Picture',
  icon: <Image />,
  fits: (layer) => layer.picture,
  summary: ({ picture }) => {
    if (!picture) return 'Fixed or data?';
    return picture.kind === 'data' ? `Data · ${picture.name}` : 'Fixed';
  },
  Panel: ({ layer, data: { picture }, set }) => (
    <>
      <Segments
        value={picture?.kind}
        options={[
          { value: 'fixed', label: 'Of the design' },
          { value: 'data', label: 'Of the app' },
        ]}
        onChange={(kind) => set('picture', kind === 'data' ? { kind, name: layer.name } : { kind })}
      />
      {picture?.kind === 'data' && (
        <Row label="Name">
          <Field
            label="Name of the picture"
            value={picture.name}
            onSave={(name) => set('picture', { kind: 'data', name })}
          />
        </Row>
      )}
    </>
  ),
};

const glows = {
  none: 'None',
  reflection: 'The picture, blurred',
  color: 'Its main color',
  shadow: 'The color of its picture, in all of its shadow',
};
/** The shadow of the whole component can have the color of the picture that is inside. */
const glowsOf = (layer: Layer) =>
  optionsOf(glows).filter(({ value }) => {
    if (value === 'none') return true;
    return value === 'shadow' ? isMain(layer) : layer.picture;
  });
const appears = { none: 'At once', fade: 'Fades in', slide: 'Slides in', grow: 'Grows' };
const hovers = { shine: 'It shines', zoom: 'It comes closer' };
type Hover = keyof typeof hovers;
const optionsOf = <T extends string>(names: Record<T, string>) =>
  Object.entries(names).map(([value, label]) => ({ value: value as T, label: label as string }));

export const effects: PartView = {
  part: 'effects',
  name: 'Effects',
  icon: <Sparkles />,
  fits: (layer) => !isText(layer) && !isScreen(layer),
  group: 'behaves',
  start: () => ({}),
  summary: ({ effects }) => {
    const { spins, glow, appears: how, hover } = effects ?? {};
    const under = hover?.map((one) => hovers[one].toLowerCase()).join(' and ');
    return [
      spins && 'Spins',
      glow && 'Glow',
      how && appears[how],
      under && `Under the pointer, ${under}`,
    ]
      .filter(Boolean)
      .join(' · ');
  },
  Panel: ({ layer, data, set }) => {
    const effects = data.effects ?? {};
    const change = (next: Effects) => set('effects', { ...effects, ...next });
    const hover = (one: Hover, on: boolean) => {
      const all = (Object.keys(hovers) as Hover[]).filter((other) =>
        other === one ? on : effects.hover?.includes(other),
      );
      const [first, ...rest] = all;
      change({ hover: first && [first, ...rest] });
    };
    return (
      <>
        <SwitchRow
          label="It spins"
          help="It says that something is loading"
          on={!!effects.spins}
          onChange={(on) => change({ spins: on || undefined })}
        />
        {(layer.picture || isMain(layer)) && (
          <Row label="Glow">
            <Select
              label="Glow"
              value={effects.glow ?? 'none'}
              options={glowsOf(layer)}
              onChange={(glow) => change({ glow: glow === 'none' ? undefined : glow })}
            />
          </Row>
        )}
        {layer.picture &&
          (Object.keys(hovers) as Hover[]).map((one) => (
            <SwitchRow
              key={one}
              label={`${hovers[one]} under the pointer`}
              on={!!effects.hover?.includes(one)}
              onChange={(on) => hover(one, on)}
            />
          ))}
        <Row label="It appears">
          <Select
            label="It appears"
            value={effects.appears ?? 'none'}
            options={optionsOf(appears)}
            onChange={(how) => change({ appears: how === 'none' ? undefined : how })}
          />
        </Row>
      </>
    );
  },
};
