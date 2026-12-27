import type { File } from '../../model/file';
import type { Saying, Unsaid } from '../../model/saying';
import { goTo } from '../bridge';

const reasons: Record<Unsaid, string> = {
  'not-translated': 'Without a translation',
  changed: 'Changed since it was translated',
  'without-key': 'Without a key',
  undecided: 'Not said if it is fixed or data',
  'key-is-gone': 'Its key is gone',
  'unknown-piece': 'Its translation has a piece that the text has not',
};

/** The texts that are still in the language of the design, and why. */
export function Left({ file, sayings }: { file: File; sayings: Saying[] }) {
  const left = sayings.filter((saying) => 'left' in saying);
  if (!left.length) return null;
  return Object.entries(reasons).map(([reason, name]) => {
    const texts = left.filter((saying) => saying.left === reason);
    if (!texts.length) return null;
    return (
      <div className="left" key={reason}>
        <p>
          {name} <span className="count">{texts.length}</span>
        </p>
        {texts.map(({ id }) => (
          <button className="small-button" key={id} onClick={() => goTo(id)}>
            {file.layers.get(id)?.words}
          </button>
        ))}
      </div>
    );
  });
}
