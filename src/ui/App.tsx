import { Eye, Files, Layers, LoaderCircle, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { readFile } from '../model/file';
import { problemsOf } from '../model/problems';
import { usePenpot } from './bridge';
import { type Opened, OpenedContext, type Tab, TabContext } from './context';
import { FileView } from './file/FileView';
import { LayerView } from './layer/LayerView';
import { PreviewView } from './preview/PreviewView';
import { ProgramNotice } from './ProgramNotice';
import { UnreadNotice } from './UnreadNotice';
import { usePaint } from './usePaint';

/** The layer that is selected and the whole file are to say things; the preview is only to look. */
export function App() {
  const { raw, selected, theme, toRead, notSaved, unread, dismiss } = usePenpot();
  const [tab, setTab] = useState<Tab>('layer');
  const file = useMemo(() => raw && readFile(raw), [raw]);
  const problems = useMemo(() => (file ? problemsOf(file) : []), [file]);
  const opened = useMemo<Opened | undefined>(
    () => file && { file, problems, selected, theme },
    [file, problems, selected, theme],
  );
  usePaint(file);
  if (!opened) return <p className="empty">Reading the file…</p>;
  return (
    <OpenedContext value={opened}>
      <TabContext value={setTab}>
        <nav className="segments tabs">
          <button aria-pressed={tab === 'layer'} onClick={() => setTab('layer')}>
            <Layers />
            This layer
          </button>
          <button aria-pressed={tab === 'file'} onClick={() => setTab('file')}>
            <Files />
            Whole file
            {toRead > 0 && (
              <LoaderCircle className="spins" aria-label={`Reading ${toRead} pages`} />
            )}
            {problems.length > 0 && (
              <span className="count" title="To fix">
                {problems.length}
              </span>
            )}
          </button>
          <button aria-pressed={tab === 'preview'} onClick={() => setTab('preview')}>
            <Eye />
            Preview
          </button>
        </nav>
        <ProgramNotice />
        {notSaved && (
          <div className="notice" role="status">
            <span>
              {notSaved.result === 'changed'
                ? 'Somebody else changed it first. This is what the file says now.'
                : `It is not saved: ${notSaved.why}`}
            </span>
            <button className="icon" aria-label="Close" onClick={dismiss}>
              <X />
            </button>
          </div>
        )}
        {unread.length > 0 && <UnreadNotice why={unread} />}
        <main key={tab}>
          {tab === 'layer' && <LayerView key={selected[0]} />}
          {tab === 'file' && <FileView />}
          {tab === 'preview' && <PreviewView />}
        </main>
      </TabContext>
    </OpenedContext>
  );
}
