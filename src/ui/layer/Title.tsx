import { AppWindow, Component, Square, Type } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Layer } from '../../model/file';
import { isComponent, isScreen, isText } from './part';

function iconOf(layer: Layer) {
  if (isText(layer)) return <Type />;
  if (isScreen(layer)) return <AppWindow />;
  return isComponent(layer) ? <Component /> : <Square />;
}

/** Which layer it is, and where. */
export function Title({
  layer,
  note,
  children,
}: {
  layer: Layer;
  note: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="title">
      <span className="kind">{iconOf(layer)}</span>
      <div>
        <h1>{isText(layer) && layer.words ? layer.words : layer.name}</h1>
        <small>{[...layer.path, layer.name].join(' › ')}</small>
        {note}
      </div>
      {children}
    </div>
  );
}
