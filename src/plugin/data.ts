import type { PluginData } from '@penpot/plugin-types';
import type { Raw, Result, Write } from '../bridge/messages';
import { fileKeys, namespace } from '../format/keys';
import { findShape } from './shapes';

/** Everything that this plugin has saved in a layer or in a file. */
export function rawOf(holder: PluginData): Raw {
  const raw: Raw = {};
  for (const key of holder.getSharedPluginDataKeys(namespace)) {
    const value = holder.getSharedPluginData(namespace, key);
    if (value) raw[key] = value;
  }
  return raw;
}

const holderOf = (target: string): PluginData | null | undefined =>
  target === 'file' ? penpot.currentFile : findShape(target);

/**
 * Writes all of it, or nothing when something is not what the window saw. It can be another person, or
 * another program that has the same file.
 */
export function write(writes: Write[]): Result {
  const pairs = writes.map((change) => ({ change, holder: holderOf(change.target) }));
  const fresh = pairs.every(
    ({ change, holder }) =>
      holder && (holder.getSharedPluginData(namespace, change.key) || null) === change.was,
  );
  if (!fresh) return { result: 'changed' };
  const put = ({ change, holder }: (typeof pairs)[number], value: string | null) =>
    holder!.setSharedPluginData(namespace, change.key, value ?? '');
  const done: typeof pairs = [];
  const block = penpot.history.undoBlockBegin();
  try {
    for (const pair of pairs) {
      put(pair, pair.change.value);
      done.push(pair);
    }
    revision.change();
  } catch (error) {
    // All of it or nothing.
    for (const pair of done.reverse()) put(pair, pair.change.was);
    return { result: 'failed', why: String(error) };
  } finally {
    penpot.history.undoBlockFinish(block);
  }
  return { result: 'done' };
}

const fileValue = (key: string) => penpot.currentFile?.getSharedPluginData(namespace, key) ?? '';

/**
 * Says to the others that something changed, and tells when somebody else did. A program also says that
 * it was here in a key that the window never writes: its `revision` can be lost under the one of here.
 */
export const revision = {
  seen: '',
  program: '',
  change() {
    this.seen = `${Date.now()}`;
    penpot.currentFile?.setSharedPluginData(namespace, fileKeys.revision, this.seen);
  },
  isNew() {
    const seen = fileValue(fileKeys.revision);
    const program = fileValue(fileKeys.program);
    const changed = seen !== this.seen || program !== this.program;
    Object.assign(this, { seen, program });
    return changed;
  },
};
