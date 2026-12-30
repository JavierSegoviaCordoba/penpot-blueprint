import { TextCursorInput } from 'lucide-react';
import { type FieldData, fieldTypes } from '../../../format';
import { Row, Select } from '../../controls/Row';
import { FieldPickers } from './fieldPickers';
import { SwitchRow } from '../../controls/Switch';
import { TokenPicker } from '../../shared/TokenPicker';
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
  choice: 'One of a list, chosen',
};

export const field: PartView = {
  part: 'field',
  name: 'Field',
  icon: <TextCursorInput />,
  fits: (layer) => isBoard(layer) && !isScreen(layer),
  group: 'is',
  start: () => ({ type: 'text' }),
  summary: ({ field }) => (field ? typeNames[field.type] : ''),
  Panel: ({ layer, data: { field }, set }) =>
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
        <FieldPickers layer={layer} field={field} set={set} />
        {(field.focusedVariant || field.duration) && (
          <TokenPicker
            label="It changes in"
            type="number"
            none="As the other clicks"
            value={field.duration}
            onPick={(duration) => set('field', { ...field, duration })}
          />
        )}
        <SwitchRow
          label="Select all on entering"
          help="What is written takes the place of what it had"
          on={!!field.selectAll}
          onChange={(on) => set('field', { ...field, selectAll: on || undefined })}
        />
      </>
    ),
};
