import { Trash2 } from 'lucide-react';
import { Name, type Piece } from '../../../format';
import { pieceName } from '../../../model/select';
import { Field } from '../../controls/Field';
import { Row } from '../../controls/Row';
import { SwitchRow } from '../../controls/Switch';
import { TokenPicker } from '../../shared/TokenPicker';

const looks = [
  { property: 'color', type: 'color', label: 'Color' },
  { property: 'weight', type: 'fontWeights', label: 'Weight' },
  { property: 'typography', type: 'typography', label: 'Typography' },
] as const;

/** What some words of a text are. */
export function PiecePanel({
  words,
  piece,
  taken,
  onChange,
}: {
  words: string;
  piece: Piece | undefined;
  /** The names of the other pieces. */
  taken: string[];
  onChange: (piece: Piece | undefined) => void;
}) {
  const now: Piece = piece ?? { name: pieceName(words, taken), words };
  const change = (next: Piece) => {
    const { data, color, weight, typography } = next;
    // Without data nor look, they are words as the others.
    onChange(data || color || weight || typography ? next : undefined);
  };
  const rename = (name: string) => {
    if (Name.safeParse(name).success && !taken.includes(name)) onChange({ ...now, name });
  };
  const setLook = (property: (typeof looks)[number]['property'], token: string | undefined) => {
    const { [property]: _, ...rest } = now;
    change(token ? { ...rest, [property]: token } : rest);
  };
  return (
    <div className="piece">
      <b>“{words}”</b>
      <SwitchRow
        label="The app puts it"
        help="A name, a number, a date…"
        on={!!now.data}
        onChange={(on) => {
          const { data: _, number: __, ...rest } = now;
          change(on ? { ...rest, data: true } : rest);
        }}
      />
      {now.data && (
        <SwitchRow
          label="It is a number"
          help="It chooses between 1 seat and 3 seats"
          on={!!now.number}
          onChange={(on) => change({ ...now, number: on || undefined })}
        />
      )}
      {piece && (
        <Row label="Name">
          <Field label="Name of the piece" value={piece.name} onSave={rename} />
        </Row>
      )}
      {looks.map(({ property, type, label }) => (
        <TokenPicker
          key={property}
          label={label}
          type={type}
          none="As the rest of the text"
          value={now[property]}
          onPick={(token) => setLook(property, token)}
        />
      ))}
      {piece && (
        <button className="remove" onClick={() => onChange(undefined)}>
          <Trash2 />
          As the other words
        </button>
      )}
    </div>
  );
}
