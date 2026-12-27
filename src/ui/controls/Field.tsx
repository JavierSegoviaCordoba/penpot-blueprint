import { type ChangeEvent, type KeyboardEvent, useState } from 'react';
import { whenSaved } from '../bridge';

interface FieldProps {
  label: string;
  value: string;
  placeholder?: string;
  /** With it, the field has several lines. */
  lines?: number;
  autoFocus?: boolean;
  onSave: (value: string) => void;
}

/**
 * Saves on leaving the field or with Enter. What is being written is never lost: if the value changes
 * meanwhile somewhere else, the field says so and the person decides.
 */
export function Field({ label, value, placeholder, lines, autoFocus, onSave }: FieldProps) {
  const [draft, setDraft] = useState<{ text: string; over: string; saving?: boolean }>();
  const props = {
    'aria-label': label,
    value: draft?.text ?? value,
    placeholder,
    autoFocus,
    spellCheck: false,
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setDraft({ text: event.target.value, over: draft?.over ?? value }),
    onBlur: () => {
      if (!draft || draft.saving) return;
      const text = lines ? draft.text.trim() : draft.text;
      if (text === value) return setDraft(undefined);
      setDraft({ ...draft, saving: true });
      onSave(text);
      whenSaved(() => setDraft((now) => (now?.saving ? undefined : now)));
    },
    onKeyDown: (event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      if (event.key === 'Enter' && !lines) event.currentTarget.blur();
      if (event.key === 'Escape') setDraft(undefined);
    },
  };
  const other = draft && !draft.saving && draft.over !== value;
  return (
    <span className="field">
      {lines ? <textarea {...props} rows={lines} /> : <input {...props} />}
      {other && <small role="status">Now it says “{value}”. Escape leaves it so.</small>}
    </span>
  );
}
