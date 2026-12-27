import { type KeyboardEvent, type ReactNode, useEffect, useRef, useState } from 'react';

export interface Choice {
  value: string;
  /** What is read, if it is not the value. */
  label?: string;
  icon?: ReactNode;
  detail?: string;
}

/** A field that finds one of many things, with the mouse or with the keyboard. */
export function Combo({
  label,
  value,
  placeholder,
  choicesOf,
  onPick,
}: {
  label: string;
  value: string;
  placeholder?: string;
  /** The choices for what is written, the best first. Empty is the start, before writing. */
  choicesOf: (search: string) => Choice[];
  onPick: (value: string) => void;
}) {
  const [draft, setDraft] = useState(value);
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => setDraft(value), [value]);

  const choices = open ? choicesOf(draft === value ? '' : draft) : [];
  const pick = (choice: Choice | undefined) => {
    if (!choice) return;
    setOpen(false);
    setDraft(choice.value);
    if (choice.value !== value) onPick(choice.value);
    input.current?.blur();
  };
  const close = () => {
    setOpen(false);
    setDraft(value);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step) {
      event.preventDefault();
      setAt(Math.max(0, Math.min(choices.length - 1, at + step)));
    }
    if (event.key === 'Enter') pick(choices[at]);
    if (event.key === 'Escape') {
      close();
      input.current?.blur();
    }
  };

  return (
    <div className="combo">
      <input
        ref={input}
        role="combobox"
        aria-label={label}
        aria-expanded={open}
        placeholder={placeholder}
        spellCheck={false}
        value={draft}
        onFocus={(event) => {
          setOpen(true);
          setAt(0);
          event.target.select();
        }}
        onChange={(event) => {
          setDraft(event.target.value);
          setAt(0);
        }}
        onBlur={close}
        onKeyDown={onKeyDown}
      />
      {open && choices.length > 0 && (
        <ul role="listbox">
          {choices.map((choice, index) => (
            <li
              key={choice.value}
              role="option"
              aria-selected={index === at}
              // The field would lose the focus, and close the list, before the click.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => pick(choice)}
            >
              {choice.icon}
              <span>{choice.label ?? choice.value}</span>
              {choice.detail && <small>{choice.detail}</small>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
