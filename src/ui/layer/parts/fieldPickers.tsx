import type { FieldData } from '../../../format';
import type { File, Layer } from '../../../model/file';
import { useOpened } from '../../context';
import { OnePicker } from '../../shared/OnePicker';
import type { PanelProps } from '../part';

/** What names something of the field is picked from what there is, so that no name is mistyped. */
export function FieldPickers({
  layer,
  field,
  set,
}: {
  layer: Layer;
  field: FieldData;
  set: PanelProps['set'];
}) {
  const { file } = useOpened();
  const variants = layer.variants.length > 1 ? layer.variants : [];
  const rows = [
    { key: 'error', label: 'Its error', none: 'No layer', all: layersInside(file, layer) },
    { key: 'focusedVariant', label: 'While writing', none: 'The same drawing', all: variants },
    { key: 'errorVariant', label: 'With an error', none: 'The same drawing', all: variants },
  ] as const;
  return rows
    .filter(({ key, all }) => all.length || field[key])
    .map(({ key, label, none, all }) => (
      <OnePicker
        key={key}
        label={label}
        none={none}
        value={field[key]}
        all={all}
        onPick={(value) => set('field', { ...field, [key]: value })}
      />
    ));
}

function layersInside(file: File, layer: Layer): string[] {
  const way = [...layer.path, layer.name].join('\n');
  const names = [...file.layers.values()]
    .filter(
      (other) =>
        other.screen === layer.screen &&
        other.component === layer.component &&
        other.path.length > layer.path.length &&
        other.path.slice(0, layer.path.length + 1).join('\n') === way,
    )
    .map((other) => other.name);
  return [...new Set(names)];
}
