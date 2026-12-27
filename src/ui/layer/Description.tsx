import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Field } from '../controls/Field';
import { type FromComponent, Origin } from '../shared/Fold';

/** What the team should know about the layer, below its name. */
export function Description({
  value,
  from,
  onSave,
}: {
  value: string;
  from?: FromComponent;
  onSave: (words: string) => void;
}) {
  const [writing, setWriting] = useState(false);
  if (writing) {
    return (
      <div onBlur={() => setWriting(false)}>
        <Field
          autoFocus
          lines={3}
          label="Description"
          placeholder="What the team should know"
          value={value}
          onSave={onSave}
        />
      </div>
    );
  }
  return (
    <>
      <button className="note" onClick={() => setWriting(true)}>
        {!value && <Plus />}
        {value || 'Add a description'}
      </button>
      {from?.own && from.inherits && <Origin {...from} />}
    </>
  );
}
