import { boardOf, type Layer } from '../../model/file';
import { goTo, usePicture } from '../bridge';
import { useOpened } from '../context';

export function Thumb({ board }: { board: string }) {
  const url = usePicture(board);
  return <i className="thumb" style={url ? { backgroundImage: `url(${url})` } : undefined} />;
}

/** The screens that have those layers, and a click that goes to each one. */
export function Places({ layers }: { layers: Layer[] }) {
  const { file } = useOpened();
  return (
    <div className="places">
      {layers.map((layer) => (
        <button key={layer.id} onClick={() => goTo(layer.id)}>
          {layer.screen && <Thumb board={layer.screen} />}
          <b>{boardOf(file, layer)?.name ?? layer.component}</b>
        </button>
      ))}
    </div>
  );
}
