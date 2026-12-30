import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ToWindow } from '../src/bridge/messages';
import { Turns } from '../src/ui/turns';

const answer = (id: number): ToWindow => ({ type: 'written', id, result: 'done' });
const failure = (id: number): ToWindow => ({ type: 'written', id, result: 'failed', why: 'x' });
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
    const id = turns.save();
    turns.receive(news);
    turns.receive(answer(id));
    expect(seen).toEqual([]);
    mouse('pointerup');
    mouse('click');
    expect(seen).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(seen).toEqual(['data', 'written', 'click']);
  });

  it('waits also when the answer comes after the click, and keeps its keys', () => {
    const id = turns.save();
    button.dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: true }));
    turns.receive(answer(id));
    expect(seen).toEqual(['written', 'shift click']);
  });

  it('clicks at once when nothing is being saved', () => {
    mouse('click');
    expect(seen).toEqual(['click']);
  });

  it('forgets the click on something that is not there any more', () => {
    const id = turns.save();
    mouse('click');
    button.remove();
    turns.receive(answer(id));
    expect(seen).toEqual(['written']);
  });

  it('goes on if nobody says that the mouse went up', () => {
    mouse('pointerdown');
    turns.receive(news);
    vi.advanceTimersByTime(1001);
    expect(seen).toEqual(['data']);
  });

  it('says that it is not saved if the answer never comes, and does not click', () => {
    const saved = vi.fn();
    turns.save();
    turns.whenSaved(saved);
    mouse('click');
    vi.advanceTimersByTime(3000);
    expect(seen).toEqual(['written']);
    expect(saved).toHaveBeenCalledExactlyOnceWith(false);
    mouse('click');
    expect(seen).toEqual(['written', 'click']);
  });

  it('knows whose answer it is', () => {
    const saved = vi.fn();
    const [first, second] = [turns.save(), turns.save()];
    turns.whenSaved(saved);
    turns.receive(failure(first));
    turns.receive(answer(first));
    expect(saved).not.toHaveBeenCalled();
    turns.receive(answer(second));
    expect(saved).toHaveBeenCalledExactlyOnceWith(false);
  });
});
