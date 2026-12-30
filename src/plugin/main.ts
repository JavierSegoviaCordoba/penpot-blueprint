import type { Result, ToPlugin, ToWindow, Write } from '../bridge/messages';
import { rawOf, revision, write } from './data';
import { drawingOf } from './drawing';
import { paint } from './paint';
import { Reader } from './reader';
import { activeThemes, tokensOf } from './tokens';
import { go, pictureOf } from './view';

// The file is the only place where the data is. The window asks for changes, and shows what comes back.

const send = (message: ToWindow) => penpot.ui.sendMessage(message);
const reader = new Reader(send);

function save(id: number, writes: Write[]) {
  const answer = resultOf(writes);
  if (answer.result === 'changed') readFile();
  if (answer.result === 'done') show(writes);
  send({ type: 'written', id, ...answer });
}

/** Penpot can fail before writing anything, as with a layer that it cannot find. */
function resultOf(writes: Write[]): Result {
  try {
    return write(writes);
  } catch (error) {
    return { result: 'failed', why: String(error) };
  }
}

/** What the file has now. It is written already, so a fault here is only of the reading. */
function show(writes: Write[]) {
  reader.written();
  const targets = new Set(writes.map((change) => change.target));
  try {
    if (targets.delete('file') && penpot.currentFile) {
      send({ type: 'data', data: rawOf(penpot.currentFile) });
    }
    reader.readLayers([...targets]);
  } catch (error) {
    send({ type: 'unread', why: String(error) });
  }
}

let watched: { id: string; listener: symbol } | undefined;

/** The words of the selected layer can change while the window is open. */
function watch([id]: string[]) {
  if (id === watched?.id) return;
  if (watched) penpot.off(watched.listener);
  watched = id
    ? { id, listener: penpot.on('shapechange', () => reader.readLayers([id]), { shapeId: id }) }
    : undefined;
}

function select() {
  const ids = penpot.selection.map((shape) => shape.id);
  reader.readLayers(ids.slice(0, 1));
  send({ type: 'selected', ids });
  watch(ids);
}

function readFile() {
  try {
    reader.readFile();
    select();
  } catch (error) {
    send({ type: 'unread', why: String(error) });
  }
}

async function sendPicture(id: string) {
  const bytes = await pictureOf(id);
  if (bytes) send({ type: 'picture', id, bytes });
}

async function sendDrawing(of: string) {
  try {
    send({ type: 'drawing', of, drawing: await drawingOf(of) });
  } catch (error) {
    send({ type: 'drawing', of, why: String(error) });
  }
}

const small = { width: 400, height: 720 };
/** Penpot makes it smaller if it does not fit. */
const large = { width: 1440, height: 1000 };

penpot.ui.open('Penpot Blueprint', `?theme=${penpot.theme}`, small);
penpot.on('selectionchange', select);
penpot.on('themechange', (theme) => send({ type: 'theme', theme }));
penpot.on('pagechange', () => reader.visited());
penpot.on('filechange', readFile);
penpot.on('contentrollback', readFile);
penpot.on('contentsave', () => send({ type: 'saved' }));

let themes = activeThemes();

/** What Penpot does not tell: another person or program wrote in the file, or there is another theme. */
function lookAround() {
  try {
    if (revision.isNew()) readFile();
    const now = activeThemes();
    if (now !== themes) send({ type: 'tokens', tokens: tokensOf() });
    themes = now;
  } catch (error) {
    send({ type: 'unread', why: String(error) });
  } finally {
    // It never stops looking, also after a fault.
    setTimeout(lookAround, 1500);
  }
}
setTimeout(lookAround, 1500);

penpot.ui.onMessage<ToPlugin>((message) => {
  switch (message.type) {
    case 'ready':
      return readFile();
    case 'back':
      return reader.readVisited();
    case 'write':
      return save(message.id, message.writes);
    case 'retry':
      return readFile();
    case 'paint':
      return paint(message.texts);
    case 'go':
      return void go(message.id);
    case 'picture':
      return void sendPicture(message.id);
    case 'draw':
      return void sendDrawing(message.id);
    case 'size': {
      const { width, height } = message.large ? large : small;
      return penpot.ui.resize(width, height);
    }
  }
});
