import { isWhole, translationsOf, usesOf } from '../../model/file';
import { renameKey, setString, unsaidKeys } from '../../model/writes';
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
  onRemove,
}: {
  textKey: string;
  onRename: (key: string) => void;
  onRemove: () => void;
}) {
  const { file } = useOpened();
  const uses = usesOf(file, textKey);
  const rename = (key: string) => {
    if (!key.trim() || translationsOf(file, key)) return;
    save(renameKey(file, textKey, key.trim()));
    onRename(key.trim());
  };
  const isUnsaid = unsaidKeys(file).includes(textKey);
  const remove = () => {
    save([setString(file, textKey, undefined)]);
    onRemove();
  };
  return (
    <>
      <section className="pad">
        <Row label="Key">
          {isWhole(file) ? (
            <Field label="Key" value={textKey} onSave={rename} />
          ) : (
            <span>{textKey}</span>
          )}
        </Row>
        {!isWhole(file) && (
          <p className="help">Its name can change when all the pages of the file are read.</p>
        )}
        <Translations textKey={textKey} />
      </section>
      <section className="pad">
        <h2>
          Used in {uses.length} {uses.length === 1 ? 'place' : 'places'}
        </h2>
        <Places layers={uses} />
        {isUnsaid && (
          <div className="tip">
            <span>
              No layer of this file says it. Another file can, if this one is its library.
            </span>
            <button className="small-button" onClick={remove}>
              Remove it and its translations
            </button>
          </div>
        )}
      </section>
    </>
  );
}
