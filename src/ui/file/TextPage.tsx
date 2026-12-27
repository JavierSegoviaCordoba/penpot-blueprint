import { translationsOf, usesOf } from '../../model/file';
import { renameKey } from '../../model/writes';
import { save } from '../bridge';
import { useOpened } from '../context';
import { Field } from '../controls/Field';
import { Row } from '../controls/Row';
import { Places } from '../shared/Place';
import { Translations } from '../shared/Translations';

/** One string: its key, what it says in each language and where it is said. */
export function TextPage({
  textKey,
  onRename,
}: {
  textKey: string;
  onRename: (key: string) => void;
}) {
  const { file } = useOpened();
  const uses = usesOf(file, textKey);
  const rename = (key: string) => {
    if (!key.trim() || translationsOf(file, key)) return;
    save(renameKey(file, textKey, key.trim()));
    onRename(key.trim());
  };
  return (
    <>
      <section className="pad">
        <Row label="Key">
          <Field label="Key" value={textKey} onSave={rename} />
        </Row>
        <Translations textKey={textKey} />
      </section>
      <section className="pad">
        <h2>
          Used in {uses.length} {uses.length === 1 ? 'place' : 'places'}
        </h2>
        <Places layers={uses} />
      </section>
    </>
  );
}
