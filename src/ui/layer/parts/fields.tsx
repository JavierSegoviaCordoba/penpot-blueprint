import { Keyboard as KeyboardIcon, TextCursorInput } from 'lucide-react';
import { type FieldData, fieldTypes, type Keyboard } from '../../../format';
import { Field } from '../../controls/Field';
import { Row, Select } from '../../controls/Row';
import { SwitchRow } from '../../controls/Switch';
import { isBoard, isScreen, type PartView } from '../part';

const typeNames: Record<FieldData['type'], string> = {
  text: 'Text',
  lines: 'Text of several lines',
  email: 'Email',
  password: 'Password',
  number: 'Number',
  amount: 'Amount of money',
  phone: 'Phone',
  date: 'Date',
  search: 'Search',
  code: 'Code, a box for each digit',
};

export const field: PartView = {
  part: 'field',
  name: 'Field',
  icon: <TextCursorInput />,
  fits: (layer) => isBoard(layer) && !isScreen(layer),
  group: 'is',
  start: () => ({ type: 'text' }),
  summary: ({ field }) => (field ? typeNames[field.type] : ''),
  Panel: ({ data: { field }, set }) =>
    field && (
      <>
        <Row label="Type">
          <Select
            label="Type"
            value={field.type}
            options={fieldTypes.map((value) => ({ value, label: typeNames[value] }))}
            onChange={(type) => set('field', { ...field, type })}
          />
        </Row>
        <Row label="Its error">
          <Field
            label="Its error"
            placeholder="The layer that says it"
            value={field.error ?? ''}
            onSave={(error) => set('field', { ...field, error: error || undefined })}
          />
        </Row>
        <SwitchRow
          label="Select all on entering"
          help="What is written takes the place of what it had"
          on={!!field.selectAll}
          onChange={(on) => set('field', { ...field, selectAll: on || undefined })}
        />
      </>
    ),
};

const enter = { none: 'As always', next: 'Goes to the next field', submit: 'Presses the button' };

export const keyboard: PartView = {
  part: 'keyboard',
  name: 'Keyboard',
  icon: <KeyboardIcon />,
  fits: (layer) => isBoard(layer) && !isScreen(layer),
  group: 'behaves',
  start: () => ({}),
  summary: ({ keyboard }) => summaryOf(keyboard ?? {}),
  Panel: ({ data: { keyboard }, set }) => {
    const change = (next: Keyboard) => set('keyboard', { ...keyboard, ...next });
    return (
      <>
        <SwitchRow
          label="The focus starts here"
          on={!!keyboard?.startsHere}
          onChange={(on) => change({ startsHere: on || undefined })}
        />
        <Row label="Enter">
          <Select
            label="Enter"
            value={keyboard?.enter ?? 'none'}
            options={Object.entries(enter).map(([value, label]) => ({
              value: value as keyof typeof enter,
              label,
            }))}
            onChange={(value) => change({ enter: value === 'none' ? undefined : value })}
          />
        </Row>
        <SwitchRow
          label="The arrows change its number"
          on={!!keyboard?.arrowsStep}
          onChange={(on) => change({ arrowsStep: on || undefined })}
        />
        <SwitchRow
          label="Tab does not stop here"
          on={!!keyboard?.tabSkips}
          onChange={(on) => change({ tabSkips: on || undefined })}
        />
      </>
    );
  },
};

function summaryOf({ startsHere, enter: key, arrowsStep, tabSkips }: Keyboard): string {
  const said = [
    startsHere && 'Starts here',
    key && `Enter: ${enter[key].toLowerCase()}`,
    arrowsStep && 'Arrows',
    tabSkips && 'No Tab',
  ];
  return said.filter(Boolean).join(' · ') || 'As always';
}
