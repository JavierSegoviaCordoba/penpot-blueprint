import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ToWindow } from '../src/bridge/messages';
import { Turns } from '../src/ui/turns';

const answer: ToWindow = { type: 'written' };
const news: ToWindow = { type: 'data', data: {} };

describe('the order between the person and the file', () => {
  const button = document.createElement('button');
  let seen: string[];
  let turns: Turns;
  let stop: () => void;
  const mouse = (type: string) => button.dispatchEvent(new MouseEvent(type, { bubbles: true }));

  beforeEach(() => {
    vi.useFakeTimers();
    seen = [];
    turns = new Turns((message) => seen.push(message.type));
    stop = turns.listen();
    document.body.append(button);
    button.onclick = (event) => seen.push(event.shiftKey ? 'shift click' : 'click');
  });
  afterEach(() => {
    stop();
    vi.useRealTimers();
  });

  it('moves nothing while the mouse is down, and clicks when what was written is saved', () => {
    mouse('pointerdown');
    turns.saved();
    turns.receive(news);
    turns.receive(answer);
    expect(seen).toEqual([]);
    mouse('pointerup');
    mouse('click');
    expect(seen).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(seen).toEqual(['data', 'written', 'click']);
  });

  it('waits also when the answer comes after the click, and keeps its keys', () => {
    turns.saved();
    button.dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: true }));
    turns.receive(answer);
    expect(seen).toEqual(['written', 'shift click']);
  });

  it('clicks at once when nothing is being saved', () => {
    mouse('click');
    expect(seen).toEqual(['click']);
  });

  it('forgets the click on something that is not there any more', () => {
    turns.saved();
    mouse('click');
    button.remove();
    turns.receive(answer);
    expect(seen).toEqual(['written']);
  });

  it('goes on if nobody says that the mouse went up', () => {
    mouse('pointerdown');
    turns.receive(news);
    vi.advanceTimersByTime(1001);
    expect(seen).toEqual(['data']);
  });

  it('goes on if the answer never comes', () => {
    turns.saved();
    mouse('click');
    vi.advanceTimersByTime(3000);
    expect(seen).toEqual(['click']);
  });
});
