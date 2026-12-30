import {
  Braces,
  Check,
  Languages,
  LayoutGrid,
  MousePointerClick,
  TriangleAlert,
} from 'lucide-react';
import { useState } from 'react';
import type { LayerData, Part } from '../../format';
import { say, unsay } from '../../model/component';
import { type Layer, seenOf, translationsOf, usesOf } from '../../model/file';
import { canSay } from '../../model/place';
import { isComplete } from '../../model/plurals';
import { save } from '../bridge';
import { keepOpen, useOpened } from '../context';
import { Fold } from '../shared/Fold';
import { Json } from '../shared/Json';
import { Places } from '../shared/Place';
import { Problems } from '../shared/Problems';
import { Translations } from '../shared/Translations';
import { AddPart } from './AddPart';
import { Description } from './Description';
import type { PartView } from './part';
import { parts } from './parts';
import { Title } from './Title';

export function LayerView() {
  const { file, selected } = useOpened();
  const layer = selected.length === 1 ? file.layers.get(selected[0]) : undefined;
  if (layer) return <OneLayer layer={layer} />;
  return (
    <p className="empty">
      <MousePointerClick />
      {selected.length > 1 ? 'Select only one layer.' : 'Select a layer: a text, a button…'}
    </p>
  );
}

function OneLayer({ layer }: { layer: Layer }) {
  const { file, problems } = useOpened();
  const seen = seenOf(file, layer);
  const { data } = seen;
  const wrong = problems.filter((problem) => problem.layers.includes(layer.id));
  /** A row that somebody has added, and that says nothing yet. */
  const [asking, setAsking] = useState<{ layer: string; part: Part }>();
  const textKey = data.text?.kind === 'fixed' ? data.text.key : '';

  const set = <P extends Part>(part: P, value: LayerData[P]) => save(say(file, layer, part, value));
  const reset = (part: Part) => save(unsay(file, layer, part));
  const remove = (part: Part) => (seen.inherited[part] == null ? reset(part) : set(part, null));

  const originOf = (part: Part) =>
    layer.origins.length
      ? {
          component: layer.component,
          inherits: seen.inherited[part] != null,
          own: seen.own.has(part),
          onReset: () => reset(part),
        }
      : undefined;

  const possible = parts.filter(
    ({ part, fits }) => (fits(layer) && canSay(layer, part)) || seen.own.has(part),
  );
  const isAdded = ({ start, asks }: PartView) => !!start || !!asks;
  const shown = possible.filter(
    (view) =>
      !isAdded(view) ||
      data[view.part] != null ||
      (asking?.layer === layer.id && asking.part === view.part),
  );
  const row = (view: PartView) => {
    const { part, name, icon, summary, startsOpen, Panel } = view;
    return (
      <Fold
        key={part}
        id={part}
        icon={icon}
        name={name}
        startsOpen={startsOpen}
        summary={summary(data, layer, file)}
        from={originOf(part)}
        onRemove={isAdded(view) && data[part] != null ? () => remove(part) : undefined}
      >
        <Panel layer={layer} data={data} set={set} />
      </Fold>
    );
  };

  return (
    <>
      <Title
        layer={layer}
        note={
          <Description
            key={layer.id}
            value={data.description ?? ''}
            from={originOf('description')}
            onSave={(words) => (words.trim() ? set('description', words) : remove('description'))}
          />
        }
      >
        {!wrong.length && (
          <span className="chip">
            <Check />
            Ready
          </span>
        )}
      </Title>
      {wrong.length > 0 && (
        <section>
          <Fold
            id="fix"
            icon={<TriangleAlert />}
            name="To fix"
            summary={<span className="count">{wrong.length}</span>}
            startsOpen
            warns
          >
            <Problems list={wrong} here />
          </Fold>
        </section>
      )}
      {(shown.length > 0 || textKey) && (
        <section>
          {shown.map(row)}
          {textKey && translationsOf(file, textKey) && <TextRows textKey={textKey} />}
        </section>
      )}
      <AddPart
        key={layer.id}
        options={possible.filter((view) => !shown.includes(view))}
        onAdd={(view) => {
          keepOpen(view.part);
          setAsking(view.asks && { layer: layer.id, part: view.part });
          if (view.start) set(view.part, view.start(layer));
        }}
      />
      <section>
        <Fold id="json" icon={<Braces />} name="JSON">
          <Json
            value={{
              [layer.id]: ownOf(seen),
              ...(textKey && { strings: { [textKey]: translationsOf(file, textKey) } }),
            }}
          />
        </Fold>
      </section>
    </>
  );
}

const ownOf = ({ data, own }: { data: LayerData; own: Set<Part> }) =>
  Object.fromEntries([...own].map((part) => [part, data[part]]));

/** What the string of a text says in each language, and where else it is said. */
function TextRows({ textKey }: { textKey: string }) {
  const { file } = useOpened();
  const words = translationsOf(file, textKey) ?? {};
  const missing = file.languages.filter((language) => !isComplete(language, words[language]));
  const uses = usesOf(file, textKey);
  return (
    <>
      <Fold
        id="languages"
        icon={<Languages />}
        name="Languages"
        summary={missing.length ? `Missing: ${missing.join(', ')}` : file.languages.join(' · ')}
        startsOpen
      >
        <Translations textKey={textKey} />
      </Fold>
      {uses.length > 1 && (
        <Fold id="uses" icon={<LayoutGrid />} name="Used in" summary={`${uses.length} places`}>
          <Places layers={uses} />
        </Fold>
      )}
    </>
  );
}
