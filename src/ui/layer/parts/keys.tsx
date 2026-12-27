import { type KeyAction, type Keyboard, type KeyName, keyActions, keyNames } from '../../../format';
import { Row, Select } from '../../controls/Row';

export const keyLabels: Record<KeyName, string> = {
  arrowUp: 'Arrow up',
  arrowDown: 'Arrow down',
  arrowLeft: 'Arrow left',
  arrowRight: 'Arrow right',
  enter: 'Enter',
  escape: 'Escape',
  tab: 'Tab',
  shiftTab: 'Shift + Tab',
};
const actions: Record<KeyAction, string> = {
  increment: 'Adds one to its number',
  decrement: 'Takes one from its number',
  next: 'Goes to the next field',
  previous: 'Goes to the field before',
  submit: 'Presses the button',
  dismiss: 'Closes what is open',
};
const none = 'As always';

/** Each key that does something of its own, and one more to choose. */
export function Keys({
  keyboard,
  onChange,
}: {
  keyboard: Keyboard;
  onChange: (keys: Keyboard['keys']) => void;
}) {
  const keys = keyboard.keys ?? {};
  const used = keyNames.filter((key) => keys[key]);
  const free = keyNames.filter((key) => !keys[key] && !isSaid(keyboard, key));
  return (
    <>
      {used.map((key) => (
        <Row key={key} label={keyLabels[key]}>
          <Select
            label={keyLabels[key]}
            value={keys[key]!}
            options={[
              ...keyActions.map((value) => ({ value, label: actions[value] })),
              { value: 'none' as const, label: none },
            ]}
            onChange={(does) =>
              onChange(does === 'none' ? without(keys, key) : { ...keys, [key]: does })
            }
          />
        </Row>
      ))}
      {free.length > 0 && (
        <Row label="Another key">
          <Select
            label="Another key"
            value="none"
            options={[
              { value: 'none' as const, label: 'Choose a key' },
              ...free.map((value) => ({ value, label: keyLabels[value] })),
            ]}
            onChange={(key) => key !== 'none' && onChange({ ...keys, [key]: 'next' })}
          />
        </Row>
      )}
    </>
  );
}

/** The other rows of the keyboard say it already. */
const isSaid = ({ arrowsStep, enter }: Keyboard, key: KeyName) =>
  key === 'enter' ? !!enter : !!arrowsStep && (key === 'arrowUp' || key === 'arrowDown');

/** The keys without those ones, or nothing if none is left. */
export function without(keys: Keyboard['keys'], ...gone: KeyName[]): Keyboard['keys'] {
  const left = Object.entries(keys ?? {}).filter(([key]) => !gone.includes(key as KeyName));
  return left.length ? Object.fromEntries(left) : undefined;
}
