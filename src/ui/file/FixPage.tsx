import { useOpened } from '../context';
import { Problems } from '../shared/Problems';

const atOnce = 50;

export function FixPage() {
  const { problems } = useOpened();
  if (!problems.length) return <p className="empty">Nothing to fix.</p>;
  return [...Map.groupBy(problems, (problem) => problem.group)].map(([group, list]) => (
    <section key={group}>
      <h2>
        {group}
        <span>{list.length}</span>
      </h2>
      <Problems list={list.slice(0, atOnce)} />
      {list.length > atOnce && <p className="help more">And {list.length - atOnce} more.</p>}
    </section>
  ));
}
