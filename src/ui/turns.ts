import type { ToWindow } from '../bridge/messages';

/** With no answer in this time, it is said that it is not saved: the window goes on, and nothing is lost. */
const patience = 3000;
/** The list of a `select`, or the mouse going out, can take the release away. */
const longPress = 1000;

/**
 * Keeps the order between the person and the file. Leaving a field saves it, and the click that left it
 * can come before the answer: over things that are about to move, and about a file that is already
 * another one. So nothing moves while the mouse is down, and a click waits for what is being saved.
 */
export class Turns {
  /** What was asked to be saved and has no answer yet. */
  private readonly saving = new Set<number>();
  private last = 0;
  /** Everything that was asked since the last rest is in the file. */
  private isWell = true;
  private pressed = false;
  private held: ToWindow[] = [];
  private late: MouseEvent | undefined;
  private after: ((isSaved: boolean) => void)[] = [];
  private timer: ReturnType<typeof setTimeout> | undefined;
  private pressing: ReturnType<typeof setTimeout> | undefined;

  constructor(private readonly show: (message: ToWindow, atOnce: boolean) => void) {}

  /** Something is asked to be saved. It gives the number that its answer has to have. */
  save(): number {
    this.saving.add(++this.last);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.giveUp(), patience);
    return this.last;
  }

  /** Runs it when everything that was asked has its answer, and says if all of it is in the file. */
  whenSaved(action: (isSaved: boolean) => void) {
    if (this.saving.size) this.after.push(action);
    else action(true);
  }

  receive(message: ToWindow) {
    if (this.pressed) this.held.push(message);
    else this.take(message);
  }

  listen() {
    const events = {
      pointerdown: () => this.press(),
      pointerup: () => this.release(),
      pointercancel: () => this.release(),
      blur: () => this.release(),
      click: (event: Event) => this.click(event as MouseEvent),
    };
    for (const [name, react] of Object.entries(events)) addEventListener(name, react, true);
    return () => {
      for (const [name, react] of Object.entries(events)) removeEventListener(name, react, true);
      clearTimeout(this.timer);
      clearTimeout(this.pressing);
    };
  }

  private press() {
    this.pressed = true;
    clearTimeout(this.pressing);
    this.pressing = setTimeout(() => this.release(), longPress);
  }

  /** The click comes just after the mouse goes up, and has to find everything where it was. */
  private release() {
    if (!this.pressed) return;
    setTimeout(() => {
      this.pressed = false;
      for (const message of this.held.splice(0)) this.take(message);
    });
  }

  private click(event: MouseEvent) {
    if (!this.saving.size) return;
    event.stopImmediatePropagation();
    event.preventDefault();
    this.late = event;
  }

  private take(message: ToWindow) {
    this.show(message, this.saving.size > 0);
    if (message.type !== 'written' || !this.saving.delete(message.id)) return;
    this.isWell &&= message.result === 'done';
    if (!this.saving.size) this.settle();
  }

  private giveUp() {
    const why = 'Penpot does not answer';
    for (const id of [...this.saving]) this.take({ type: 'written', id, result: 'failed', why });
  }

  private settle() {
    clearTimeout(this.timer);
    const { late, isWell } = this;
    this.late = undefined;
    this.isWell = true;
    for (const action of this.after.splice(0)) action(isWell);
    // A click can take the person to another place, and what is not saved would be lost.
    if (!isWell) return;
    if (!(late?.target instanceof Element) || !late.target.isConnected) return;
    const { shiftKey, ctrlKey, metaKey, altKey, detail } = late;
    const again = { bubbles: true, cancelable: true, shiftKey, ctrlKey, metaKey, altKey, detail };
    late.target.dispatchEvent(new MouseEvent('click', again));
  }
}
