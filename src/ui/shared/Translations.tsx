import type { Plural, Words } from '../../format';
import { libraryOf, sourceOf, translationsOf } from '../../model/file';
import { languageName } from '../../model/languages';
import { piecesIn } from '../../model/pieces';
import { exampleOf, isComplete, isPlural, mainForm, pluralFormsOf } from '../../model/plurals';
import { setPlural, setWords } from '../../model/writes';
import { save } from '../bridge';
import { useOpened } from '../context';
import { Field } from '../controls/Field';
import { SwitchRow } from '../controls/Switch';

/** What a string says in each language. */
export function Translations({ textKey }: { textKey: string }) {
  const { file } = useOpened();
  const words = translationsOf(file, textKey) ?? {};
  const source = sourceOf(file);
  const library = libraryOf(file, textKey);
  if (library) {
    return (
      <>
        <p className="help">It is a string of the library {library.owner.name}: change it there.</p>
        {Object.entries(words).map(([language, said]) => (
          <div className="language" key={language}>
            <Code language={language} words={said} />
            <span className="source">{mainForm(said)}</span>
          </div>
        ))}
      </>
    );
  }
  const plural = isPlural(words[source]);
  const hasNumber = piecesIn(mainForm(words[source])).size > 0;
  return (
    <div className="languages">
      {(hasNumber || plural) && (
        <SwitchRow
          label="Changes with the number"
          help="1 seat, 3 seats"
          on={plural}
          onChange={(on) => save(setPlural(file, textKey, on))}
        />
      )}
      {file.languages.map((language) => (
        <div className="language" key={language}>
          <Code language={language} words={words[language]} />
          <Said
            language={language}
            words={words[language]}
            plural={plural}
            fromDesign={language === source}
            onSave={(next) => save(setWords(file, textKey, language, next))}
          />
        </div>
      ))}
    </div>
  );
}

function Code({ language, words }: { language: string; words: Words | undefined }) {
  return (
    <span
      className={`code ${isComplete(language, words) ? '' : 'missing'}`}
      title={languageName(language)}
    >
      {language}
    </span>
  );
}

function Said({
  language,
  words,
  plural,
  fromDesign,
  onSave,
}: {
  language: string;
  words: Words | undefined;
  plural: boolean;
  fromDesign: boolean;
  onSave: (words: Words) => void;
}) {
  const name = languageName(language);
  if (plural) {
    const forms: Plural = isPlural(words) ? words : { other: words ?? '' };
    return (
      <div className="forms">
        {pluralFormsOf(language).map((form) => (
          <label key={form}>
            <small title={form}>{form === 'other' ? 'Others' : exampleOf(language, form)}</small>
            <Field
              label={`${name}, ${form}`}
              value={forms[form] ?? ''}
              placeholder="Missing"
              onSave={(said) => onSave({ ...forms, [form]: said })}
            />
          </label>
        ))}
      </div>
    );
  }
  if (fromDesign) {
    return (
      <span className="source">
        {mainForm(words)}
        <small>from the layer</small>
      </span>
    );
  }
  return (
    <Field
      label={name}
      value={mainForm(words)}
      placeholder={`Missing in ${name}`}
      onSave={onSave}
    />
  );
}
