import { ChevronRight } from 'lucide-react';
import { useOpened } from '../context';
import { type Page, pages } from './pages';

export function Menu({ onOpen }: { onOpen: (id: string) => void }) {
  const opened = useOpened();
  const row = ({ id, icon, name, value }: Page) => (
    <button key={id} className="line" onClick={() => onOpen(id)}>
      {icon}
      <b>{name}</b>
      <span className="gap" />
      <small>{value(opened)}</small>
      <ChevronRight />
    </button>
  );
  const [fix, json] = ['fix', 'json'].map((id) => pages.find((page) => page.id === id)!);
  const others = pages.filter((page) => page !== fix && page !== json);
  return (
    <>
      {opened.problems.length > 0 && <section className="warns">{row(fix)}</section>}
      <section>{others.map(row)}</section>
      <section>{row(json)}</section>
    </>
  );
}
