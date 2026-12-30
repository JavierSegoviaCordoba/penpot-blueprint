import { ChartNoAxesColumn } from 'lucide-react';
import { Row } from '../../controls/Row';
import { Segments } from '../../controls/Segments';
import { isMain, isScreen, isText, type PartView } from '../part';

const sides = [
  { value: 'width', label: 'Width' },
  { value: 'height', label: 'Height' },
] as const;

export const progress: PartView = {
  part: 'progress',
  name: 'Progress',
  icon: <ChartNoAxesColumn />,
  // The component is the track: what fills is inside it.
  fits: (layer) => !isText(layer) && !isScreen(layer) && !isMain(layer),
  group: 'behaves',
  start: () => 'width',
  summary: ({ progress }) => sides.find(({ value }) => value === progress)?.label ?? '',
  Panel: ({ data, set }) => (
    <>
      <p className="help">
        The part that fills, as in a progress bar or in a chart. The app says how much.
      </p>
      <Row label="What grows">
        <Segments
          value={data.progress ?? undefined}
          options={[...sides]}
          onChange={(side) => set('progress', side)}
        />
      </Row>
    </>
  ),
};
