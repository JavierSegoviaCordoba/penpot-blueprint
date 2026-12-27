import { Keyboard as KeyboardIcon } from 'lucide-react';
import { type Keyboard, keyNames } from '../../../format';
import { Row, Select } from '../../controls/Row';
import { SwitchRow } from '../../controls/Switch';
import { isBoard, isScreen, type PartView } from '../part';
import { keyLabels, Keys, without } from './keys';

const enter = { none: 'As always', next: 'Goes to the next field', submit: 'Presses the button' };

export const keyboard: PartView = {
  part: 'keyboard',
  name: 'Keyboard',
  icon: <KeyboardIcon />,
  fits: (layer) => isBoard(layer) && !isScreen(layer),
  group: 'behaves',
  start: () => ({}),
  summary: ({ keyboard }) => summaryOf(keyboard ?? {}),
  Panel: ({ data, set }) => {
    const keyboard = data.keyboard ?? {};
    const change = (next: Keyboard) => set('keyboard', { ...keyboard, ...next });
    return (
      <>
        <SwitchRow
          label="The focus starts here"
          on={!!keyboard.startsHere}
          onChange={(on) => change({ startsHere: on || undefined })}
        />
        <Row label="Enter">
          <Select
            label="Enter"
            value={keyboard.enter ?? 'none'}
            options={Object.entries(enter).map(([value, label]) => ({
              value: value as keyof typeof enter,
              label,
            }))}
            onChange={(value) =>
              change(
                value === 'none'
                  ? { enter: undefined }
                  : { enter: value, keys: without(keyboard.keys, 'enter') },
              )
            }
          />
        </Row>
        <SwitchRow
          label="The arrows change its number"
          on={!!keyboard.arrowsStep}
          onChange={(on) =>
            change(
              on
                ? { arrowsStep: true, keys: without(keyboard.keys, 'arrowUp', 'arrowDown') }
                : { arrowsStep: undefined },
            )
          }
        />
        <SwitchRow
          label="Tab does not stop here"
          on={!!keyboard.tabSkips}
          onChange={(on) => change({ tabSkips: on || undefined })}
        />
        <Keys keyboard={keyboard} onChange={(keys) => change({ keys })} />
      </>
    );
  },
};

function summaryOf({ startsHere, enter: key, arrowsStep, tabSkips, keys }: Keyboard): string {
  const said = [
    startsHere && 'Starts here',
    key && `Enter: ${enter[key].toLowerCase()}`,
    arrowsStep && 'Arrows',
    tabSkips && 'No Tab',
    ...keyNames.filter((name) => keys?.[name]).map((name) => keyLabels[name]),
  ];
  return said.filter(Boolean).join(' · ') || 'As always';
}
