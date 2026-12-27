import { Maximize2, Minimize2, RefreshCw } from 'lucide-react';
import { useMemo } from 'react';
import type { File, Layer } from '../../model/file';
import { sourceOf } from '../../model/file';
import { languageName } from '../../model/languages';
import { languagesOf, type Saying, sayingOf } from '../../model/saying';
import { useKept, useOpened } from '../context';
import { Segments } from '../controls/Segments';
import { Canvas } from './Canvas';
import { Left } from './Left';
import { useDrawing } from './useDrawing';
import { useWindowSize } from './useWindowSize';

type Part = 'board' | 'layer';

/** The board of the selected layer in another language, drawn here. Nothing is written in the file. */
export function Preview({ layer }: { layer: Layer }) {
  const { file } = useOpened();
  const languages = languagesOf(file);
  const other = languages.find((language) => language !== sourceOf(file)) ?? sourceOf(file);
  const [chosen, setLanguage] = useKept('preview.language', other);
  const language = languages.includes(chosen) ? chosen : other;
  const [part, setPart] = useKept<Part>('preview.part', 'board');
  const [large, setLarge] = useKept('preview.large', false);
  const { drawing, why, waiting, ask } = useDrawing(layer.id, layer.words);

  useWindowSize(large);

  const texts = useMemo(() => textsIn(file, layer), [file, layer]);
  const words = useMemo(() => new Map(texts.map(({ id, words }) => [id, words])), [texts]);
  const sayings = useMemo<Saying[]>(
    () =>
      language === sourceOf(file)
        ? []
        : texts.flatMap((text) => sayingOf(file, text, language) ?? []),
    [file, texts, language],
  );
  const isBoard = drawing?.id === layer.id;

  return (
    <div className={`preview ${large ? 'large' : ''}`}>
      <div className="preview-bar">
        <Segments
          value={language}
          options={languages.map((value) => ({
            value,
            label: large ? languageName(value) : value,
          }))}
          onChange={setLanguage}
        />
        <span className="gap" />
        {!isBoard && (
          <Segments<Part>
            value={part}
            options={[
              { value: 'board', label: 'Board' },
              { value: 'layer', label: 'Layer' },
            ]}
            onChange={setPart}
          />
        )}
        <button className="icon" aria-label="Draw it again" onClick={ask}>
          <RefreshCw className={waiting ? 'spins' : ''} />
        </button>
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
        <Canvas
          drawing={drawing}
          words={words}
          sayings={sayings}
          only={part === 'layer' && !isBoard ? layer.id : undefined}
        />
      )}
      <p className="help">
        An approximate view, drawn in this window: the design does not change.
        {languages.length < 2 && ' The file has only one language: add another one in Languages.'}
      </p>
      <Left file={file} sayings={sayings} />
    </div>
  );
}

/** The texts that are seen in the board of a layer, or in its component. */
function textsIn(file: File, { screen, path, name, id }: Layer): Layer[] {
  const top = path[0] ?? name;
  return [...file.layers.values()].filter(
    (one) =>
      one.kind === 'text' &&
      !one.hidden &&
      (screen ? one.screen === screen : one.id === id || (!one.screen && one.path[0] === top)),
  );
}
