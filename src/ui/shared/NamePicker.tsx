import { type Choice, Combo } from '../controls/Combo';
import { includes } from '../controls/Search';

/** The names that there are, and what is written if it is another one. */
export function nameChoices(names: Choice[], search: string): Choice[] {
  const fresh = search.trim();
  const exists = names.some(({ value }) => value.toLowerCase() === fresh.toLowerCase());
  return [
    ...names.filter(({ value, label }) => includes(label ?? value, search)),
    ...(fresh && !exists ? [{ value: fresh, label: `Create “${fresh}”` }] : []),
  ];
}

/** A name that is picked among the ones that the file has, or a new one. */
export function NamePicker({
  label,
  placeholder = 'Search or create one',
  none,
  value,
  names,
  onPick,
}: {
  label: string;
  placeholder?: string;
  /** What it says without a name, if it can be without it. */
  none?: string;
  value: string;
  names: Choice[];
  onPick: (name: string) => void;
}) {
  return (
    <Combo
      label={label}
      placeholder={none ?? placeholder}
      value={value}
      choicesOf={(search) => [
        ...(none && value && !search ? [{ value: '', label: none }] : []),
        ...nameChoices(names, search),
      ]}
      onPick={onPick}
    />
  );
}
