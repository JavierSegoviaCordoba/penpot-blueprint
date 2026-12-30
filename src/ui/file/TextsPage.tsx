import { ChevronRight } from 'lucide-react';
import { sourceOf, usesOf } from '../../model/file';
import { isComplete, mainForm } from '../../model/plurals';
import { unsaidKeys } from '../../model/writes';
import { repeatedKeys } from '../../model/problems/strings';
import { useKept, useOpened } from '../context';
import { includes, Search } from '../controls/Search';

const filters = { all: 'All', missing: 'Not translated', repeated: 'Repeated', unsaid: 'Not used' };
type Filter = keyof typeof filters;

export function TextsPage({ onOpen }: { onOpen: (key: string) => void }) {
  const { file } = useOpened();
  const { strings, languages } = file;
  const [search, setSearch] = useKept('texts.search', '');
  const [filter, setFilter] = useKept<Filter>('texts.filter', 'all');

  const missingIn = (key: string) =>
    languages.filter((language) => !isComplete(language, strings[key][language]));
  const all = Object.keys(strings).sort();
  const lists: Record<Filter, string[]> = {
    all,
    missing: all.filter((key) => missingIn(key).length > 0),
    repeated: repeatedKeys(file).flat().sort(),
    unsaid: unsaidKeys(file).sort(),
  };
  const says = (key: string) => languages.map((language) => mainForm(strings[key][language]));
  const shown = lists[filter].filter((key) => includes(`${key} ${says(key).join(' ')}`, search));

  return (
    <>
      <div className="bar">
        <Search placeholder="Search a key or a text" value={search} onChange={setSearch} />
        <div className="filters">
          {(Object.keys(filters) as Filter[]).map((id) => (
            <button key={id} aria-pressed={filter === id} onClick={() => setFilter(id)}>
              {filters[id]}
              <span>{lists[id].length}</span>
            </button>
          ))}
        </div>
      </div>
      {!shown.length && (
        <p className="empty">{search ? 'No text says that.' : 'There is nothing here.'}</p>
      )}
      {[...Map.groupBy(shown, (key) => key.split('.')[0])].map(([area, keys]) => (
        <section key={area}>
          <h2>{area}</h2>
          {keys.map((key) => (
            <button className="line two" key={key} onClick={() => onOpen(key)}>
              <span>
                <b>{mainForm(strings[key][sourceOf(file)])}</b>
                <small>{key}</small>
              </span>
              {missingIn(key).map((language) => (
                <span className="code missing" key={language}>
                  {language}
                </span>
              ))}
              <small>{usesOf(file, key).length}×</small>
              <ChevronRight />
            </button>
          ))}
        </section>
      ))}
    </>
  );
}
