import { ChevronLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { sourceOf } from '../../model/file';
import { mainForm } from '../../model/plurals';
import { useKept, useOpened } from '../context';
import { Menu } from './Menu';
import { pages } from './pages';
import { TextPage } from './TextPage';

/** Everything of the file. A row of the menu goes in, and the arrow comes back to where it was. */
export function FileView() {
  const { file } = useOpened();
  const [[id, textKey], setRoute] = useKept<string[]>('route', []);
  const page = pages.find((one) => one.id === id);
  if (!page) return <Menu onOpen={(next) => setRoute([next])} />;
  if (textKey && file.strings[textKey]) {
    const says = mainForm(file.strings[textKey][sourceOf(file)]);
    return (
      <Inside name={says || textKey} value={page.name} onBack={() => setRoute([id])}>
        <TextPage
          textKey={textKey}
          onRename={(key) => setRoute([id, key])}
          onRemove={() => setRoute([id])}
        />
      </Inside>
    );
  }
  return (
    <Inside name={page.name} onBack={() => setRoute([])}>
      <page.View onOpen={(key) => setRoute([id, key])} />
    </Inside>
  );
}

function Inside({
  name,
  value,
  onBack,
  children,
}: {
  name: string;
  value?: string;
  onBack: () => void;
  children: ReactNode;
}) {
  return (
    <>
      <div className="back">
        <button aria-label="Back" onClick={onBack}>
          <ChevronLeft />
        </button>
        <h1>{name}</h1>
        <small>{value}</small>
      </div>
      {children}
    </>
  );
}
