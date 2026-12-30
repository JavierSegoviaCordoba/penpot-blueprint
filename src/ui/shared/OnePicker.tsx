import { Combo } from '../controls/Combo';
import { Row } from '../controls/Row';
import { includes } from '../controls/Search';

/** A row with one of the names that there are, or none. Nothing else can be written in it. */
export function OnePicker({
  label,
  none,
  value,
  all,
  onPick,
}: {
  label: string;
  /** What it says without a name. */
  none: string;
  value: string | undefined;
  all: string[];
  onPick: (value: string | undefined) => void;
}) {
  return (
    <Row label={label}>
      <Combo
        label={label}
        placeholder={none}
        value={value ?? ''}
        choicesOf={(search) =>
          [{ value: '', label: none }, ...all.map((name) => ({ value: name, label: name }))].filter(
            (choice) => includes(choice.label, search),
          )
        }
        onPick={(name) => onPick(name || undefined)}
      />
    </Row>
  );
}
