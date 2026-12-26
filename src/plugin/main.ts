import type { ToPlugin, ToWindow, Write } from '../bridge/messages';
import { rawOf, revision, write } from './data';
import { placeOf, readLayer } from './layer';
import { paint } from './paint';
import { scan } from './scan';
import { findShape } from './shapes';
import { go, pictureOf } from './view';

// The file is the only place where the data is. The window asks for changes, and shows what comes back.

const send = (message: ToWindow) => penpot.ui.sendMessage(message);
const selected = () => penpot.selection.map((shape) => shape.id);

let reading = false;
let again = false;

/** Reads the file and shows it. If somebody asks meanwhile, it is read once more at the end. */
async function read() {
  again = reading;
  if (reading) return;
  reading = true;
  try {
    revision.isNew();
    const file = await scan();
    if (file) send({ type: 'file', file, selected: selected(), theme: penpot.theme });
  } finally {
    reading = false;
  }
  if (again) await read();
}

function readLayers(ids: string[]) {
  const shapes = ids.map(findShape).filter((shape) => shape !== null);
  if (shapes.length) {
    send({ type: 'layers', layers: shapes.map((shape) => readLayer(shape, placeOf(shape))) });
  }
}

function save(writes: Write[]) {
  if (!write(writes)) {
    send({ type: 'conflict', writes });
    void read();
    return;
  }
  const targets = new Set(writes.map((change) => change.target));
  if (targets.delete('file') && penpot.currentFile) {
    send({ type: 'data', data: rawOf(penpot.currentFile) });
  }
  readLayers([...targets]);
}

let watched: { id: string; listener: symbol } | undefined;

/** The words of the selected layer can change while the window is open. */
function watch([id]: string[]) {
  if (id === watched?.id) return;
  if (watched) penpot.off(watched.listener);
  watched = id
    ? { id, listener: penpot.on('shapechange', () => readLayers([id]), { shapeId: id }) }
    : undefined;
}

function select() {
  const ids = selected();
  readLayers(ids.slice(0, 1));
  send({ type: 'selected', ids });
  watch(ids);
}

async function sendPicture(id: string) {
  const bytes = await pictureOf(id);
  if (bytes) send({ type: 'picture', id, bytes });
}

penpot.ui.open('Penpot Blueprint', `?theme=${penpot.theme}`, { width: 400, height: 720 });
penpot.on('selectionchange', select);
penpot.on('themechange', (theme) => send({ type: 'theme', theme }));
penpot.on('filechange', () => void read());
penpot.on('contentrollback', () => void read());

/** Another person or another program wrote in the file. */
function lookForOthers() {
  if (!reading && revision.isNew()) void read();
  setTimeout(lookForOthers, 2000);
}
setTimeout(lookForOthers, 2000);

penpot.ui.onMessage<ToPlugin>((message) => {
  switch (message.type) {
    case 'ready':
      watch(selected());
      return void read();
    case 'read':
      return void read();
    case 'write':
      return save(message.writes);
    case 'paint':
      return paint(message.texts);
    case 'go':
      return void go(message.id);
    case 'picture':
      return void sendPicture(message.id);
  }
});
