import type { ToWindow } from '../bridge/messages';

/** With no answer in this time, the window goes on. */
const patience = 3000;
/** The list of a `select`, or the mouse going out, can take the release away. */
const longPress = 1000;

/**
 * Keeps the order between the person and the file. Leaving a field saves it, and the click that left it
 * can come before the answer: over things that are about to move, and about a file that is already
 * another one. So nothing moves while the mouse is down, and a click waits for what is being saved.
 */
export class Turns {
  private saving = 0;
  private pressed = false;
  private held: ToWindow[] = [];
  private late: MouseEvent | undefined;
  private after: (() => void)[] = [];
  private timer: ReturnType<typeof setTimeout> | undefined;
  private pressing: ReturnType<typeof setTimeout> | undefined;

  constructor(private readonly show: (message: ToWindow, atOnce: boolean) => void) {}

  /** Something was asked to be saved. */
  saved() {
    this.saving++;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.settle(), patience);
  }

  /** Runs it when everything that was asked is in the file, and seen. */
  whenSaved(action: () => void) {
    if (this.saving) this.after.push(action);
    else action();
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
    if (!this.saving) return;
    event.stopImmediatePropagation();
    event.preventDefault();
    this.late = event;
  }

  private take(message: ToWindow) {
    this.show(message, this.saving > 0);
    if (message.type !== 'written') return;
    this.saving = Math.max(0, this.saving - 1);
    if (!this.saving) this.settle();
  }

  private settle() {
    clearTimeout(this.timer);
    this.saving = 0;
    for (const action of this.after.splice(0)) action();
    const { late } = this;
    this.late = undefined;
    if (!(late?.target instanceof Element) || !late.target.isConnected) return;
    const { shiftKey, ctrlKey, metaKey, altKey, detail } = late;
    const again = { bubbles: true, cancelable: true, shiftKey, ctrlKey, metaKey, altKey, detail };
    late.target.dispatchEvent(new MouseEvent('click', again));
  }
}
