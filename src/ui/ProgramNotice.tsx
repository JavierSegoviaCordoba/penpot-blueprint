import { Bot } from 'lucide-react';
import { useEffect, useState } from 'react';
import { programOf } from '../model/program';
import { useOpened } from './context';

/** A program is writing in the file: what it changes at the same time as the person can be lost. */
export function ProgramNotice() {
  const { data } = useOpened().file.raw;
  const [now, setNow] = useState(Date.now);
  const program = programOf(data, Math.max(now, Date.now()));
  const left = program?.left;
  useEffect(() => {
    if (left === undefined) return;
    const timer = setTimeout(() => setNow(Date.now()), left);
    return () => clearTimeout(timer);
  }, [left, now]);
  if (!program) return null;
  return (
    <div className="notice info" role="status">
      <Bot />
      <span>
        <b>{program.name}</b> is connected. Take care not to change the same things.
      </span>
    </div>
  );
}
