import { tell } from './bridge';

/** Something of the file could not be read, so what is missing here can be there. */
export function UnreadNotice({ why }: { why: string[] }) {
  return (
    <div className="notice" role="status">
      <span>
        {why.length === 1 ? 'Something' : `${why.length} pages`} could not be read: {why[0]}
      </span>
      <button className="small-button" onClick={() => tell({ type: 'retry' })}>
        Try again
      </button>
    </div>
  );
}
