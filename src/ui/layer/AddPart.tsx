import { Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { includes, Search } from '../controls/Search';
import type { PartView } from './part';

/** The rows that a layer can have and has not. */
export function AddPart({
  options,
  onAdd,
}: {
  options: PartView[];
  onAdd: (view: PartView) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    box.current?.scrollIntoView({ block: 'nearest' });
    const outside = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false);
    addEventListener('pointerdown', outside);
    addEventListener('keydown', escape);
    return () => {
      removeEventListener('pointerdown', outside);
      removeEventListener('keydown', escape);
    };
  }, [open]);

  if (!options.length) return null;
  if (!open) {
    return (
      <button className="add" onClick={() => setOpen(true)}>
        <Plus />
        Add
      </button>
    );
  }
  const found = options.filter((option) => includes(option.name, search));
  const add = (view: PartView | undefined) => {
    if (!view) return;
    setOpen(false);
    setSearch('');
    onAdd(view);
  };
  return (
    <div className="adding" ref={box}>
      <Search
        autoFocus
        placeholder="Add…"
        value={search}
        onChange={setSearch}
        onEnter={() => add(found[0])}
      />
      {found.map((view) => (
        <button className="line" key={view.part} onClick={() => add(view)}>
          {view.icon}
          <b>{view.name}</b>
        </button>
      ))}
      {!found.length && <p className="help">This layer has nothing like that.</p>}
    </div>
  );
}
