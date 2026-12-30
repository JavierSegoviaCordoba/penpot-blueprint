import { Database, Languages, Link2, Type } from 'lucide-react';
import type { TextData } from '../../../format';
import { type File, type Layer, translationsOf, sourceOf } from '../../../model/file';
import { keysThatSay, suggestKey } from '../../../model/keys';
import { templateOf } from '../../../model/pieces';
import { mainForm } from '../../../model/plurals';
import { chooseKey, setPart, setPieces } from '../../../model/writes';
import { save } from '../../bridge';
import { useOpened } from '../../context';
import { type Choice, Combo } from '../../controls/Combo';
import { Field } from '../../controls/Field';
import { Row } from '../../controls/Row';
import { includes } from '../../controls/Search';
import { Segments } from '../../controls/Segments';
import { SwitchRow } from '../../controls/Switch';
import { isText, type PanelProps, type PartView } from '../part';
import { PiecesEditor } from './PiecesEditor';

const kinds = [
  { value: 'fixed', label: 'Fixed', icon: <Languages /> },
  { value: 'data', label: 'Data', icon: <Database /> },
] as const;

function TextPanel({ layer, data, set }: PanelProps) {
  const { file } = useOpened();
  const { text } = data;
  const choose = (kind: TextData['kind']) => {
    if (kind === 'data') return set('text', { kind, name: layer.name });
    // Its key is proposed at once: the one of the same text, or a new one.
    const [same] = keysThatSay(file, layer.words);
    const key = same ?? suggestKey(file, layer, layer.words);
    save(chooseKey(file, layer, { kind, key }, layer.words));
  };
  return (
    <>
      <Segments value={text?.kind} options={[...kinds]} onChange={choose} />
      {!text && (
        <p className="help">
          Fixed: the design says it, and it is translated. Data: the app puts it, as a name or a
          price.
        </p>
      )}
      {text?.kind === 'data' && (
        <>
          <Row label="Name">
            <Field
              label="Name of the data"
              value={text.name}
              onSave={(name) => set('text', { ...text, name })}
            />
          </Row>
          <SwitchRow
            label="It is a number"
            help="Without it, it is a text: 007 stays 007"
            on={!!text.number}
            onChange={(on) => set('text', { ...text, number: on || undefined })}
          />
        </>
      )}
      {text?.kind === 'fixed' && <FixedPanel layer={layer} text={text} file={file} />}
    </>
  );
}

function FixedPanel({
  layer,
  text,
  file,
}: {
  layer: Layer;
  text: TextData & { kind: 'fixed' };
  file: File;
}) {
  const template = templateOf(layer.words, text.pieces);
  const twin = keysThatSay(file, template).find((key) => key !== text.key);
  const { chosen: _, ...always } = text;
  const pick = (key: string) => save(chooseKey(file, layer, { ...text, key }, template));
  return (
    <>
      <PiecesEditor
        words={layer.words}
        pieces={text.pieces ?? []}
        onChange={(pieces) => save(setPieces(file, layer, text, pieces))}
      />
      <Row label="Key">
        <Combo
          label="Key"
          value={text.key}
          placeholder="Find or write a key"
          choicesOf={(search) => keyChoices(file, search, suggestKey(file, layer, template))}
          onPick={pick}
        />
      </Row>
      <SwitchRow
        label="The app chooses it"
        help="It is one of several texts, as the label of a status"
        on={!!text.chosen}
        onChange={(on) => save(setPart(layer, 'text', on ? { ...text, chosen: true } : always))}
      />
      {twin && (
        <div className="tip">
          <span>Another key says the same</span>
          <button className="small-button" onClick={() => pick(twin)}>
            <Link2 />
            Use {twin}
          </button>
        </div>
      )}
    </>
  );
}

function keyChoices(file: File, search: string, suggestion: string): Choice[] {
  const strings = [file.strings, ...file.libraries.map((library) => library.all)];
  const keys = [...new Set(strings.flatMap((all) => Object.keys(all)))].sort();
  const says = (key: string) => mainForm(translationsOf(file, key)?.[sourceOf(file)]);
  const found = keys.filter((key) => includes(`${key} ${says(key)}`, search)).slice(0, 7);
  const fresh = search.trim() || suggestion;
  const isNew = !keys.includes(fresh);
  return [
    ...(isNew ? [{ value: fresh, detail: 'New key' }] : []),
    ...found.map((key) => ({ value: key, detail: says(key) })),
  ];
}

export const text: PartView = {
  part: 'text',
  name: 'Text',
  icon: <Type />,
  fits: isText,
  startsOpen: true,
  Panel: TextPanel,
  summary: ({ text }) => {
    if (!text) return 'Fixed or data?';
    if (text.kind === 'data') {
      return ['Data', text.name, text.number && 'A number'].filter(Boolean).join(' · ');
    }
    return [text.key || 'Without a key', text.chosen && 'One of several']
      .filter(Boolean)
      .join(' · ');
  },
};
