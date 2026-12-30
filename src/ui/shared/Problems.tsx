import { lineOf, type Problem } from '../../model/problems';
import { goTo, save } from '../bridge';
import { useTab } from '../context';

/** What is left to fix, with a click that goes there and the ways to fix it. */
export function Problems({ list, here = false }: { list: Problem[]; here?: boolean }) {
  const setTab = useTab();
  const open = (layer: string) => {
    goTo(layer);
    setTab('layer');
  };
  return list.map((problem) => {
    const fixes = [problem.autoFix ?? [], problem.proposals ?? []].flat();
    return (
      <article className="problem" key={problem.id}>
        {here ? (
          <p>
            <b>{problem.group}</b>
            <small>{lineOf(problem)}</small>
          </p>
        ) : (
          <button disabled={!problem.layers.length} onClick={() => open(problem.layers[0])}>
            <b>{problem.title}</b>
            <small>{lineOf(problem)}</small>
          </button>
        )}
        {fixes.length > 0 && (
          <div>
            {fixes.map((fix) => (
              <button key={fix.label} className="small-button" onClick={() => save(fix.writes)}>
                {fix.label}
              </button>
            ))}
          </div>
        )}
      </article>
    );
  });
}
