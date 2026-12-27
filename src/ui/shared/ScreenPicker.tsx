import { useState } from 'react';
import { goTo } from '../bridge';
import { useOpened } from '../context';
import { includes, Search } from '../controls/Search';
import { Thumb } from './Place';

/** One of the screens of the file, found by its name or by its picture. */
export function ScreenPicker({
  except,
  value,
  onPick,
}: {
  except: string | null;
  value: string;
  onPick: (screen: { id: string; name: string; file?: string }) => void;
}) {
  const { boards, elsewhere } = useOpened().file;
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(!value);
  const chosen = boards.find((board) => board.id === value);
  if (chosen && !open) {
    return (
      <div className="chosen">
        <Thumb board={chosen.id} />
        <div>
          <b>{chosen.name}</b>
          <small>{chosen.page}</small>
        </div>
        <button onClick={() => goTo(chosen.id)}>Go</button>
        <button onClick={() => setOpen(true)}>Change</button>
      </div>
    );
  }
  const far = elsewhere.get(value);
  if (far && !open) {
    return (
      <div className="chosen">
        <div>
          <b>{far.name}</b>
          <small>{far.fileName}</small>
        </div>
        <button onClick={() => setOpen(true)}>Change</button>
      </div>
    );
  }
  const found = boards.filter((board) => board.id !== except && includes(board.name, search));
  const others = [...elsewhere]
    .filter(([, screen]) => search && includes(screen.name, search))
    .sort(([, a], [, b]) => a.name.localeCompare(b.name));
  const pick = (screen: { id: string; name: string; file?: string }) => {
    onPick(screen);
    setOpen(false);
  };
  return (
    <>
      <Search placeholder="Search a screen" value={search} onChange={setSearch} />
      <div className="screens">
        {found.slice(0, 30).map((board) => (
          <button key={board.id} aria-pressed={board.id === value} onClick={() => pick(board)}>
            <Thumb board={board.id} />
            <b>{board.name}</b>
          </button>
        ))}
      </div>
      {others.slice(0, 20).map(([id, screen]) => (
        <button
          className="elsewhere"
          key={id}
          aria-pressed={id === value}
          onClick={() => pick({ id, name: screen.name, file: screen.file })}
        >
          <b>{screen.name}</b>
          <small>{screen.fileName}</small>
        </button>
      ))}
      {!found.length && !others.length && <p className="help">No screen has that name.</p>}
      {found.length > 30 && <p className="help">And {found.length - 30} more: write its name.</p>}
    </>
  );
}
