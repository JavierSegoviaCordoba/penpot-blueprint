import type { PluginData } from '@penpot/plugin-types';
import type { Raw, Write } from '../bridge/messages';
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
export function write(writes: Write[]): boolean {
  const pairs = writes.map((change) => ({ change, holder: holderOf(change.target) }));
  const fresh = pairs.every(
    ({ change, holder }) =>
      holder && (holder.getSharedPluginData(namespace, change.key) || null) === change.was,
  );
  if (!fresh) return false;
  const block = penpot.history.undoBlockBegin();
  try {
    for (const { change, holder } of pairs) {
      holder!.setSharedPluginData(namespace, change.key, change.value ?? '');
    }
    revision.change();
  } finally {
    penpot.history.undoBlockFinish(block);
  }
  return true;
}

/** Says to the others that something changed, and tells when somebody else did. */
export const revision = {
  seen: '',
  read: () => penpot.currentFile?.getSharedPluginData(namespace, fileKeys.revision) ?? '',
  change() {
    this.seen = `${Date.now()}`;
    penpot.currentFile?.setSharedPluginData(namespace, fileKeys.revision, this.seen);
  },
  isNew() {
    const now = this.read();
    const changed = now !== this.seen;
    this.seen = now;
    return changed;
  },
};
