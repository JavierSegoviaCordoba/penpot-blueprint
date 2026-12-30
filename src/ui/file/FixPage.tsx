import { WandSparkles } from 'lucide-react';
import { autoFixesOf } from '../../model/problems';
import { save } from '../bridge';
import { useOpened } from '../context';
import { Problems } from '../shared/Problems';

const atOnce = 50;

export function FixPage() {
  const { problems } = useOpened();
  if (!problems.length) return <p className="empty">Nothing to fix.</p>;
  const sure = problems.filter((problem) => problem.autoFix);
  return (
    <>
      {sure.length > 0 && (
        <div className="fix-all">
          <p>
            <b>{sure.length === 1 ? '1 has' : `${sure.length} have`} one right answer</b>
            <small>What the design already says. The rest is for you to decide.</small>
          </p>
          <button className="small-button" onClick={() => save(autoFixesOf(problems))}>
            <WandSparkles />
            {sure.length === 1 ? 'Fix it' : 'Fix them all'}
          </button>
        </div>
      )}
      {[...Map.groupBy(problems, (problem) => problem.group)].map(([group, list]) => (
        <section key={group}>
          <h2>
            {group}
            <span>{list.length}</span>
          </h2>
          <Problems list={list.slice(0, atOnce)} />
          {list.length > atOnce && <p className="help more">And {list.length - atOnce} more.</p>}
        </section>
      ))}
    </>
  );
}
