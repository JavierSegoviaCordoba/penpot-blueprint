import type { Click } from '../../../format';
import { namesInClicks } from '../../../model/names';
import { useOpened } from '../../context';
import { Row } from '../../controls/Row';
import { NamePicker } from '../../shared/NamePicker';
import { ScreenPicker } from '../../shared/ScreenPicker';

interface DestinationProps<K extends Click['kind']> {
  click: Click & { kind: K };
  /** The board of the click. */
  screen: string | null;
  set: (click: Click) => void;
}

/** Where a click leaves the app to, and the screen that it comes back to. */
export function Outside({ click, screen, set }: DestinationProps<'outside'>) {
  const { back, ...rest } = click;
  return (
    <>
      <Names
        kind="outside"
        label="Goes to"
        value={click.name}
        onPick={(name) => set({ ...click, name })}
      />
      <p className="help">
        {back ? 'Then it comes back to:' : 'It leaves for good, unless it comes back to a screen:'}
      </p>
      <ScreenPicker
        key={back?.id}
        except={screen}
        value={back?.id ?? ''}
        onPick={({ id, name, file }) => set({ ...rest, back: { id, name, ...(file && { file }) } })}
      />
      {back && (
        <button className="small-button" onClick={() => set(rest)}>
          It does not come back
        </button>
      )}
    </>
  );
}

/** A screen that is not drawn yet, so there is no board to choose. */
export function Missing({ click, set }: DestinationProps<'missing'>) {
  const { name, ...rest } = click;
  return (
    <>
      <p className="help">It stays in “To fix” until somebody draws it.</p>
      <Names
        kind="missing"
        label="Screen"
        none="Without a name"
        value={name ?? ''}
        onPick={(next) => set(next ? { ...rest, name: next } : rest)}
      />
    </>
  );
}

function Names({
  kind,
  label,
  ...picker
}: {
  kind: 'outside' | 'missing';
  label: string;
  none?: string;
  value: string;
  onPick: (name: string) => void;
}) {
  const names = namesInClicks(useOpened().file, kind).map(({ name, times }) => ({
    value: name,
    detail: `${times} ${times === 1 ? 'click' : 'clicks'}`,
  }));
  return (
    <Row label={label}>
      <NamePicker label={label} names={names} {...picker} />
    </Row>
  );
}
