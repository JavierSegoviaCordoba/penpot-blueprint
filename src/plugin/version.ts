/** If this Penpot is that version or an older one. One whose number is not known is a new one. */
export function isUpTo(major: number, minor: number): boolean {
  const [, ...numbers] = /^(\d+)\.(\d+)/.exec(penpot.version) ?? [];
  if (!numbers.length) return false;
  const [itsMajor, itsMinor] = numbers.map(Number);
  return itsMajor < major || (itsMajor === major && itsMinor <= minor);
}
