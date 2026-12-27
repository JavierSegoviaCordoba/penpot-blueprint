import type { Token } from '../../bridge/messages';
import { useOpened } from '../context';
import { Combo } from '../controls/Combo';
import { Row } from '../controls/Row';
import { includes } from '../controls/Search';

/** A row with the tokens of a type. A file without them has nothing to choose, so it has no row. */
export function TokenPicker({
  label,
  type,
  none,
  value,
  onPick,
}: {
  label: string;
  type: Token['type'];
  /** What happens without a token. */
  none: string;
  value: string | undefined;
  onPick: (token: string | undefined) => void;
}) {
  const tokens = useOpened().file.tokens.filter((token) => token.type === type);
  if (!tokens.length && !value) return null;
  return (
    <Row label={label}>
      <Combo
        label={label}
        value={value ?? ''}
        placeholder={none}
        choicesOf={(search) => [
          ...(value && !search ? [{ value: '', label: none }] : []),
          ...choicesOf(tokens, search),
        ]}
        onPick={(token) => onPick(token || undefined)}
      />
    </Row>
  );
}

const choicesOf = (tokens: Token[], search: string) =>
  tokens
    .filter((token) => includes(token.name, search))
    .slice(0, 40)
    .map((token) => ({
      value: token.name,
      icon: token.type === 'color' && <i className="swatch" style={{ background: token.value }} />,
      detail: token.type === 'color' ? '' : token.value.slice(0, 24),
    }));
