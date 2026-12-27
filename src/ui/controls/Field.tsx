import { type ChangeEvent, type KeyboardEvent, useState } from 'react';

interface FieldProps {
  label: string;
  value: string;
  placeholder?: string;
  /** With it, the field has several lines. */
  lines?: number;
  onSave: (value: string) => void;
}

/**
 * Saves on leaving the field or with Enter. What is being written is never lost: if the value changes
 * meanwhile somewhere else, the field says so and the person decides.
 */
export function Field({ label, value, placeholder, lines, onSave }: FieldProps) {
  const [draft, setDraft] = useState<{ text: string; over: string }>();
  const props = {
    'aria-label': label,
    value: draft?.text ?? value,
    placeholder,
    spellCheck: false,
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setDraft({ text: event.target.value, over: draft?.over ?? value }),
    onBlur: () => {
      if (draft && draft.text !== value) onSave(draft.text);
      setDraft(undefined);
    },
    onKeyDown: (event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      if (event.key === 'Enter' && !lines) event.currentTarget.blur();
      if (event.key === 'Escape') setDraft(undefined);
    },
  };
  const other = draft && draft.over !== value;
  return (
    <span className="field">
      {lines ? <textarea {...props} rows={lines} /> : <input {...props} />}
      {other && <small role="status">Now it says “{value}”. Escape leaves it so.</small>}
    </span>
  );
}
