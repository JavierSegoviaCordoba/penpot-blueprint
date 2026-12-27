import { ChevronDown, ChevronRight, RotateCcw, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { useKept } from '../context';

export interface FromComponent {
  /** The name of the component that the layer follows. */
  component: string;
  /** The component says something of it. */
  inherits: boolean;
  /** This copy says another thing. */
  own: boolean;
  onReset: () => void;
}

/** A row that opens where it is. Closed, it says in a few words what it has. */
export function Fold({
  id,
  icon,
  name,
  summary,
  startsOpen = false,
  warns = false,
  from,
  onRemove,
  children,
}: {
  id: string;
  icon: ReactNode;
  name: string;
  summary?: ReactNode;
  startsOpen?: boolean;
  warns?: boolean;
  from?: FromComponent;
  onRemove?: () => void;
  children: ReactNode;
}) {
  const [open, setOpen] = useKept(`open.${id}`, startsOpen);
  return (
    <div className={`fold ${open ? 'open' : ''} ${warns ? 'warns' : ''}`}>
      <button className="line" aria-expanded={open} onClick={() => setOpen(!open)}>
        {icon}
        <b>{name}</b>
        <span className="gap" />
        {!open && <small>{summary}</small>}
        {open ? <ChevronDown /> : <ChevronRight />}
      </button>
      {open && (
        <div className="inside">
          {children}
          {from && (from.inherits || from.own) && <Origin {...from} />}
          {onRemove && (
            <button className="remove" onClick={onRemove}>
              <Trash2 />
              Remove
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function Origin({ component, inherits, own, onReset }: FromComponent) {
  return (
    <div className="origin">
      <small>{own ? 'Only in this copy' : `From the component ${component}`}</small>
      {own && inherits && (
        <button onClick={onReset}>
          <RotateCcw />
          Use the one of {component}
        </button>
      )}
    </div>
  );
}
