import { useState } from 'react';
import type { Board } from '../../bridge/messages';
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
  onPick: (board: Board) => void;
}) {
  const { boards } = useOpened().file;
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
  const found = boards.filter((board) => board.id !== except && includes(board.name, search));
  const pick = (board: Board) => {
    onPick(board);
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
      {!found.length && <p className="help">No screen has that name.</p>}
      {found.length > 30 && <p className="help">And {found.length - 30} more: write its name.</p>}
    </>
  );
}
