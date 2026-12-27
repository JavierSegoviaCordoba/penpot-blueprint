import { List, MoveVertical } from 'lucide-react';
import { Field } from '../../controls/Field';
import { Row } from '../../controls/Row';
import { Segments } from '../../controls/Segments';
import { isBoard, type PartView } from '../part';

export const list: PartView = {
  part: 'list',
  name: 'It repeats',
  icon: <List />,
  fits: (layer) => isBoard(layer) && layer.children > 0,
  start: (layer) => ({ name: layer.name }),
  summary: ({ list }) => list?.name ?? '',
  Panel: ({ layer, data, set }) => (
    <>
      <p className="help">
        The app puts as many as it has. The {layer.children} of the design are samples.
      </p>
      <Row label="Name">
        <Field
          label="Name of the list"
          value={data.list?.name ?? ''}
          onSave={(name) => set('list', { name })}
        />
      </Row>
    </>
  ),
};

export const scroll: PartView = {
  part: 'scroll',
  name: 'It scrolls',
  icon: <MoveVertical />,
  fits: isBoard,
  start: () => 'vertical',
  summary: ({ scroll }) => (scroll === 'horizontal' ? 'Sideways' : 'Up and down'),
  Panel: ({ data, set }) => (
    <Segments
      value={data.scroll ?? undefined}
      options={[
        { value: 'vertical', label: 'Up and down' },
        { value: 'horizontal', label: 'Sideways' },
      ]}
      onChange={(value) => set('scroll', value)}
    />
  ),
};
