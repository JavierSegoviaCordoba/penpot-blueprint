import { Trash2 } from 'lucide-react';
import type { Token } from '../../../bridge/messages';
import { Name, type Piece } from '../../../format';
import { pieceName } from '../../../model/select';
import { useOpened } from '../../context';
import { Combo } from '../../controls/Combo';
import { Field } from '../../controls/Field';
import { Row } from '../../controls/Row';
import { includes } from '../../controls/Search';
import { SwitchRow } from '../../controls/Switch';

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
  const { tokens } = useOpened().file;
  const now: Piece = piece ?? { name: pieceName(words, taken), words };
  const change = (next: Piece) => {
    const { data, color, weight, typography } = next;
    // Without data nor look, they are words as the others.
    onChange(data || color || weight || typography ? next : undefined);
  };
  const rename = (name: string) => {
    if (Name.safeParse(name).success && !taken.includes(name)) onChange({ ...now, name });
  };
  const setLook = (property: (typeof looks)[number]['property'], token: string) => {
    const { [property]: _, ...rest } = now;
    change(token === none ? rest : { ...rest, [property]: token });
  };
  return (
    <div className="piece">
      <b>“{words}”</b>
      <SwitchRow
        label="The app puts it"
        help="A name, a number, a date…"
        on={!!now.data}
        onChange={(on) => {
          const { data: _, ...rest } = now;
          change(on ? { ...rest, data: true } : rest);
        }}
      />
      {piece && (
        <Row label="Name">
          <Field label="Name of the piece" value={piece.name} onSave={rename} />
        </Row>
      )}
      {looks
        .filter(({ type }) => tokens.some((token) => token.type === type))
        .map(({ property, type, label }) => (
          <Row key={property} label={label}>
            <Combo
              label={label}
              value={now[property] ?? ''}
              placeholder="As the rest of the text"
              choicesOf={(search) => tokenChoices(tokens, type, search, !!now[property])}
              onPick={(token) => setLook(property, token)}
            />
          </Row>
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

const none = 'As the rest of the text';

function tokenChoices(tokens: Token[], type: Token['type'], search: string, chosen: boolean) {
  const found = tokens
    .filter((token) => token.type === type && includes(token.name, search))
    .slice(0, 40)
    .map((token) => ({
      value: token.name,
      icon: type === 'color' && <i className="swatch" style={{ background: token.value }} />,
      detail: type === 'color' ? '' : token.value.slice(0, 24),
    }));
  return chosen && !search ? [{ value: none }, ...found] : found;
}
