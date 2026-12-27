import { Eye, LoaderCircle, Maximize2, Minimize2 } from 'lucide-react';
import { useMemo } from 'react';
import { type Layer, sourceOf } from '../../model/file';
import { languageName } from '../../model/languages';
import { languagesOf, sayingOf } from '../../model/saying';
import { useKept, useOpened } from '../context';
import { Segments } from '../controls/Segments';
import { Canvas } from './Canvas';
import { useDrawing } from './useDrawing';
import { useWindowSize } from './useWindowSize';

/** What is selected, in another language. It is only to look: nothing is said nor written here. */
export function PreviewView() {
  const { file, selected } = useOpened();
  const layer = selected.length === 1 ? file.layers.get(selected[0]) : undefined;
  if (layer) return <Preview layer={layer} />;
  return (
    <p className="empty">
      <Eye />
      {selected.length > 1 ? 'Select only one layer.' : 'Select a screen, or any layer of it.'}
    </p>
  );
}

function Preview({ layer }: { layer: Layer }) {
  const { file } = useOpened();
  const source = sourceOf(file);
  const languages = languagesOf(file);
  const other = languages.find((one) => one !== source) ?? source;
  const [chosen, setLanguage] = useKept('preview.language', other);
  const language = languages.includes(chosen) ? chosen : other;
  const [large, setLarge] = useKept('preview.large', false);
  useWindowSize(large);

  const { of, drawing, why } = useDrawing(layer.id) ?? {};
  const sayings = useMemo(() => {
    if (!drawing || language === source) return [];
    return Object.entries(drawing.words).flatMap(([id, words]) => {
      const text = file.layers.get(id);
      return (text && sayingOf(file, { ...text, words }, language)) ?? [];
    });
  }, [file, drawing, language, source]);
  const missing = sayings.filter((one) => 'left' in one && drawing?.seen.includes(one.id)).length;
  const short = languages.length > 2 && !large;

  return (
    <div className={`preview ${large ? 'large' : ''}`}>
      <div className="preview-bar">
        <b title={layer.name}>{layer.name}</b>
        <span className="gap" />
        {of !== layer.id && <LoaderCircle className="spins" aria-label="Drawing it" />}
        <Segments
          value={language}
          options={languages.map((value) => ({
            value,
            label: short ? value : languageName(value),
          }))}
          onChange={setLanguage}
        />
        <button
          className="icon"
          aria-label={large ? 'Smaller' : 'Larger'}
          onClick={() => setLarge(!large)}
        >
          {large ? <Minimize2 /> : <Maximize2 />}
        </button>
      </div>
      {why && <p className="help">Penpot could not draw it. {why}</p>}
      {drawing && (
        <div title="An approximate view: the design does not change">
          <Canvas
            drawing={drawing}
            words={drawing.words}
            sayings={sayings}
            only={of === drawing.id ? undefined : of}
          />
        </div>
      )}
      {missing > 0 && (
        <p className="missing-texts">
          <span className="count">{missing}</span>
          <span>
            {missing === 1 ? 'text' : 'texts'} without {languageName(language)}
          </span>
        </p>
      )}
    </div>
  );
}
