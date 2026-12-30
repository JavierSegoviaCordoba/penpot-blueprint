import { useMemo } from 'react';
import { goTo } from '../bridge';
import { useKept, useOpened } from '../context';
import { includes, Search } from '../controls/Search';
import { Thumb } from '../shared/Place';

export function ScreensPage() {
  const { file, problems } = useOpened();
  const [search, setSearch] = useKept('screens.search', '');
  const wrong = useMemo(() => {
    const count = new Map<string, number>();
    for (const problem of problems) {
      const screens = new Set(problem.layers.map((id) => file.layers.get(id)?.screen ?? ''));
      for (const screen of screens) count.set(screen, (count.get(screen) ?? 0) + 1);
    }
    return count;
  }, [file, problems]);
  const undecided = new Set(file.undecided);
  const found = [...file.undecided, ...file.boards].filter((board) =>
    includes(`${board.name} ${board.page}`, search),
  );
  return (
    <>
      <div className="bar">
        <Search placeholder="Search a screen" value={search} onChange={setSearch} />
      </div>
      {!found.length && <p className="empty">No screen has that name.</p>}
      <div className="screens">
        {found.slice(0, 60).map((board) => (
          <button key={board.id} onClick={() => goTo(board.id)}>
            <Thumb board={board.id} />
            <b>{board.name}</b>
            {undecided.has(board) ? (
              <span className="count">To decide</span>
            ) : wrong.has(board.id) ? (
              <span className="count">{wrong.get(board.id)} to fix</span>
            ) : (
              <small>Ready</small>
            )}
          </button>
        ))}
      </div>
      {found.length > 60 && (
        <p className="help more">And {found.length - 60} more: write its name.</p>
      )}
    </>
  );
}
