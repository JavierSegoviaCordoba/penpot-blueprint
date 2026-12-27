import type { Problem } from '../../model/problems';
import { goTo, save } from '../bridge';
import { useTab } from '../context';

/** What is left to fix, with a click that goes there and the fixes that have only one right answer. */
export function Problems({ list, here = false }: { list: Problem[]; here?: boolean }) {
  const setTab = useTab();
  const open = (layer: string) => {
    goTo(layer);
    setTab('layer');
  };
  return list.map((problem) => (
    <article className="problem" key={problem.id}>
      {here ? (
        <p>
          <b>{problem.group}</b>
          <small>{problem.detail}</small>
        </p>
      ) : (
        <button disabled={!problem.layers.length} onClick={() => open(problem.layers[0])}>
          <b>{problem.title}</b>
          <small>{problem.detail}</small>
        </button>
      )}
      {problem.fixes.length > 0 && (
        <div>
          {problem.fixes.map((fix) => (
            <button key={fix.label} className="small-button" onClick={() => save(fix.writes)}>
              {fix.label}
            </button>
          ))}
        </div>
      )}
    </article>
  ));
}
