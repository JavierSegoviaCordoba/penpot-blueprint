import { X } from 'lucide-react';
import type { Layer } from '../../model/file';
import { statesOf, statesOfScreen } from '../../model/states';
import { goTo } from '../bridge';
import { useOpened } from '../context';
import { type Choice, Combo } from '../controls/Combo';
import { includes } from '../controls/Search';
import { Thumb } from '../shared/Place';

/** The state that a screen draws: one of the file, or a new one. */
export function StatePicker({
  value,
  onPick,
}: {
  value: string;
  onPick: (state: string | undefined) => void;
}) {
  const { file } = useOpened();
  if (value) {
    return (
      <div className="tagged">
        <span className="tag">
          {value}
          <button className="icon" aria-label="Remove the state" onClick={() => onPick(undefined)}>
            <X />
          </button>
        </span>
      </div>
    );
  }
  const choicesOf = (search: string): Choice[] => {
    const states = statesOf(file);
    const fresh = search.trim();
    const exists = states.some(({ name }) => name.toLowerCase() === fresh.toLowerCase());
    return [
      ...states
        .filter(({ name }) => includes(name, search))
        .map(({ name, screens }) => ({
          value: name,
          detail: `${screens} ${screens === 1 ? 'screen' : 'screens'}`,
        })),
      ...(fresh && !exists ? [{ value: fresh, label: `Create “${fresh}”` }] : []),
    ];
  };
  return (
    <Combo
      label="State"
      value=""
      placeholder="Search or create one"
      choicesOf={choicesOf}
      onPick={onPick}
    />
  );
}

/** Every state of that screen, and a click that goes to each one. */
export function States({ layer }: { layer: Layer }) {
  const states = statesOfScreen(useOpened().file, layer);
  if (states.length < 2) return null;
  return (
    <div className="screens states">
      {states.map(({ board, state }) => (
        <button key={board} aria-pressed={board === layer.id} onClick={() => goTo(board)}>
          <Thumb board={board} />
          <b>{state ?? 'Normal'}</b>
        </button>
      ))}
    </div>
  );
}
