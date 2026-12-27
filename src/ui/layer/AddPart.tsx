import { Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { includes, Search } from '../controls/Search';
import type { Group, PartView } from './part';

const groups: [Group, string][] = [
  ['is', 'What it is'],
  ['behaves', 'How it behaves'],
];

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
  const found = groups
    .map(([group, name]) => ({
      name,
      views: options.filter((view) => view.group === group && includes(view.name, search)),
    }))
    .filter(({ views }) => views.length);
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
        onEnter={() => add(found[0]?.views[0])}
      />
      {found.map(({ name, views }) => (
        <div role="group" aria-label={name} key={name}>
          <h2>{name}</h2>
          {views.map((view) => (
            <button className="line" key={view.part} onClick={() => add(view)}>
              {view.icon}
              <b>{view.name}</b>
            </button>
          ))}
        </div>
      ))}
      {!found.length && <p className="help">This layer has nothing like that.</p>}
    </div>
  );
}
