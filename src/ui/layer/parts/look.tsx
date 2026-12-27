import { AlignLeft, Image, Sparkles } from 'lucide-react';
import type { Effects } from '../../../format';
import { Field } from '../../controls/Field';
import { Row, Select } from '../../controls/Row';
import { Segments } from '../../controls/Segments';
import { SwitchRow } from '../../controls/Switch';
import { isScreen, isText, type PartView } from '../part';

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

const glows = { none: 'None', reflection: 'The picture, blurred', color: 'Its main color' };
const appears = { none: 'At once', fade: 'Fades in', slide: 'Slides in', grow: 'Grows' };
const optionsOf = <T extends string>(names: Record<T, string>) =>
  Object.entries(names).map(([value, label]) => ({ value: value as T, label: label as string }));

export const effects: PartView = {
  part: 'effects',
  name: 'Effects',
  icon: <Sparkles />,
  fits: (layer) => !isText(layer) && !isScreen(layer),
  start: () => ({}),
  summary: ({ effects }) => {
    const { spins, glow, appears: how } = effects ?? {};
    return [spins && 'Spins', glow && 'Glow', how && appears[how]].filter(Boolean).join(' · ');
  },
  Panel: ({ layer, data, set }) => {
    const effects = data.effects ?? {};
    const change = (next: Effects) => set('effects', { ...effects, ...next });
    return (
      <>
        <SwitchRow
          label="It spins"
          help="It says that something is loading"
          on={!!effects.spins}
          onChange={(on) => change({ spins: on || undefined })}
        />
        {layer.picture && (
          <Row label="Glow">
            <Select
              label="Glow"
              value={effects.glow ?? 'none'}
              options={optionsOf(glows)}
              onChange={(glow) => change({ glow: glow === 'none' ? undefined : glow })}
            />
          </Row>
        )}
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

export const description: PartView = {
  part: 'description',
  name: 'Description',
  icon: <AlignLeft />,
  fits: () => true,
  start: () => '',
  summary: ({ description }) => description || 'Empty',
  Panel: ({ data, set }) => (
    <Field
      lines={3}
      label="Description"
      placeholder="What the team should know about this layer"
      value={data.description ?? ''}
      onSave={(value) => set('description', value)}
    />
  ),
};
