import { Trash2 } from 'lucide-react';
import { languageName } from '../../model/languages';
import { isComplete } from '../../model/plurals';
import { setLanguages } from '../../model/writes';
import { save } from '../bridge';
import { useOpened } from '../context';
import { Combo } from '../controls/Combo';
import { includes } from '../controls/Search';

const known =
  'ar bg ca cs da de el en es et eu fa fi fr gl he hi hr hu id it ja ko lt lv ms nb nl pl pt ro ru sk sl sr sv th tr uk vi zh'.split(
    ' ',
  );

export function LanguagesPage() {
  const { file } = useOpened();
  const { languages } = file;
  const strings = Object.values(file.strings);
  const add = (code: string) => save(setLanguages(file, [...languages, code]));
  const remove = (code: string) =>
    save(
      setLanguages(
        file,
        languages.filter((language) => language !== code),
      ),
    );
  const choices = (search: string) =>
    known
      .filter((code) => !languages.includes(code))
      .filter((code) => includes(`${code} ${languageName(code)}`, search))
      .map((code) => ({ value: code, detail: languageName(code) }));

  return (
    <>
      <section>
        {languages.map((code, index) => (
          <div className="line still" key={code}>
            <span className="code">{code}</span>
            <b>{languageName(code)}</b>
            <span className="gap" />
            <small>
              {index === 0
                ? 'The one of the design'
                : `${strings.filter((words) => isComplete(code, words[code])).length} of ${strings.length}`}
            </small>
            {index > 0 && (
              <button
                className="icon"
                aria-label={`Remove ${languageName(code)}`}
                onClick={() => remove(code)}
              >
                <Trash2 />
              </button>
            )}
          </div>
        ))}
      </section>
      <section className="pad">
        <h2>Add a language</h2>
        <Combo
          label="Add a language"
          value=""
          placeholder="French, German…"
          choicesOf={choices}
          onPick={add}
        />
        <p className="help">If a language is removed, what it said stays in case it comes back.</p>
      </section>
    </>
  );
}
