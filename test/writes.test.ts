import { describe, expect, it } from 'vitest';
import { seenOf, usesOf } from '../src/model/file';
import { suggestKey } from '../src/model/keys';
import {
  chooseKey,
  mergeKeys,
  renameKey,
  setPart,
  setPieces,
  setPlural,
  unsaidKeys,
} from '../src/model/writes';
import { after, file, layer } from './files';

const fixed = (key: string) => ({ text: { kind: 'fixed' as const, key } });
const pay = { en: 'Pay now', es: 'Pagar ahora' };

describe('a change', () => {
  it('says what was there, so nothing is written over what nobody saw', () => {
    const read = file({ layers: [layer({ id: 'a', says: { scroll: 'vertical' } })] });
    const [write] = setPart(read.layers.get('a')!, 'scroll', 'horizontal');
    expect(write.was).toBe(read.raw.layers[0].data.scroll);
  });
});

describe('choosing a key', () => {
  it('makes the string with the words of the layer', () => {
    const read = file({ layers: [layer({ id: 'a', words: 'Pay now' })] });
    const next = after(
      read,
      chooseKey(read, read.layers.get('a')!, { kind: 'fixed', key: 'home.pay_now' }, 'Pay now'),
    );
    expect(next.strings).toEqual({ 'home.pay_now': { en: 'Pay now' } });
    expect(usesOf(next, 'home.pay_now')).toHaveLength(1);
  });

  it('takes the translations with it when nobody else says the old one', () => {
    const read = file({
      layers: [layer({ id: 'a', words: 'Pay now', says: fixed('old') })],
      strings: { old: pay },
    });
    const text = { kind: 'fixed' as const, key: 'new' };
    const next = after(read, chooseKey(read, read.layers.get('a')!, text, 'Pay now'));
    expect(next.strings).toEqual({ new: pay });
  });

  it('leaves the old one when another layer says it', () => {
    const read = file({
      layers: ['a', 'b'].map((id) => layer({ id, words: 'Pay now', says: fixed('old') })),
      strings: { old: pay },
    });
    const text = { kind: 'fixed' as const, key: 'new' };
    const next = after(read, chooseKey(read, read.layers.get('a')!, text, 'Pay now'));
    expect(next.strings).toEqual({ old: pay, new: { en: 'Pay now' } });
  });

  it('leaves the old one, with its translations, when the new one was there', () => {
    const read = file({
      layers: [layer({ id: 'a', words: 'Pay now', says: fixed('old') })],
      strings: { old: pay, new: { en: 'Pay' } },
    });
    const text = { kind: 'fixed' as const, key: 'new' };
    const next = after(read, chooseKey(read, read.layers.get('a')!, text, 'Pay now'));
    expect(next.strings).toEqual(read.strings);
    expect(unsaidKeys(next)).toEqual(['old']);
  });
});

describe('while some page is not read', () => {
  const read = file({
    layers: [layer({ id: 'a', words: 'Pay now', says: fixed('old') })],
    strings: { old: pay, unsaid: pay },
    unread: 1,
  });

  it('the old key stays, because a layer of that page can say it', () => {
    const text = { kind: 'fixed' as const, key: 'new' };
    const next = after(read, chooseKey(read, read.layers.get('a')!, text, 'Pay now'));
    expect(next.strings).toMatchObject({ old: pay, new: { en: 'Pay now' } });
  });

  it('nothing is changed everywhere, and no key is said to be unused', () => {
    expect(() => renameKey(read, 'old', 'new')).toThrow('not read');
    expect(() => mergeKeys(read, 'old', ['unsaid'])).toThrow('not read');
    expect(unsaidKeys(read)).toEqual([]);
  });
});

describe('the pieces of a text', () => {
  it('do not change that the app chooses it', () => {
    const text = { kind: 'fixed' as const, key: 'seats', chosen: true as const };
    const read = file({ layers: [layer({ id: 'a', words: '3 seats', says: { text } })] });
    const pieces = [{ name: 'count', words: '3', data: true as const }];
    const next = after(read, setPieces(read, read.layers.get('a')!, text, pieces));
    expect(seenOf(next, next.layers.get('a')!).data.text).toEqual({ ...text, pieces });
  });
});

describe('the keys', () => {
  it('are made of the screen and of the first words', () => {
    const read = file({
      layers: [layer({ id: 'a', words: 'Pay now' })],
      strings: { 'home.pay_now': { en: 'Pay it later' } },
    });
    expect(suggestKey(read, read.layers.get('a')!, '{count} años más')).toBe('home.anos_mas');
    expect(suggestKey(read, read.layers.get('a')!, 'Pay now')).toBe('home.pay_now_2');
  });

  it('become one without losing a translation', () => {
    const read = file({
      layers: [
        layer({ id: 'a', words: 'Pay now', says: fixed('a') }),
        layer({ id: 'b', words: 'Pay now', says: fixed('b') }),
      ],
      strings: { a: { en: 'Pay now' }, b: pay },
    });
    const next = after(read, mergeKeys(read, 'a', ['b']));
    expect(next.strings).toEqual({ a: pay });
    expect(usesOf(next, 'a')).toHaveLength(2);
  });

  it('change their name in every layer', () => {
    const read = file({
      layers: [layer({ id: 'a', words: 'Pay now', says: fixed('a') })],
      strings: { a: pay },
    });
    const next = after(read, renameKey(read, 'a', 'payment.pay_now'));
    expect(next.strings).toEqual({ 'payment.pay_now': pay });
    expect(seenOf(next, next.layers.get('a')!).data.text).toMatchObject({ key: 'payment.pay_now' });
  });
});

describe('the pieces of a text', () => {
  const words = 'Hi Jane, see you soon';
  const start = file({
    layers: ['a', 'b'].map((id) => layer({ id, words, says: id === 'a' ? fixed('home.hi') : {} })),
    strings: { 'home.hi': { en: words, es: 'Hola {name}' } },
  });
  const jane = { name: 'name', words: 'Jane', data: true as const };
  const textOf = (read: typeof start, id: string) => {
    const { text } = seenOf(read, read.layers.get(id)!).data;
    return text?.kind === 'fixed' ? text : undefined;
  };

  it('change the string with them, and not a key that somebody chose', () => {
    const next = after(
      start,
      setPieces(start, start.layers.get('a')!, fixed('home.hi').text, [jane]),
    );
    expect(next.strings['home.hi']).toEqual({ en: 'Hi {name}, see you soon', es: 'Hola {name}' });
    expect(textOf(next, 'a')).toEqual({ ...fixed('home.hi').text, pieces: [jane] });
  });

  it('change a key that was only proposed, and never add a number to it', () => {
    let read = file({
      layers: [layer({ id: 'a', words, says: fixed('home.hi_jane_see_you') })],
      strings: { 'home.hi_jane_see_you': { en: words } },
    });
    for (const name of ['jane', 'name', 'who']) {
      const pieces = [{ ...jane, name }];
      read = after(read, setPieces(read, read.layers.get('a')!, textOf(read, 'a')!, pieces));
    }
    expect(read.strings).toEqual({ 'home.hi_see_you_soon': { en: 'Hi {who}, see you soon' } });
  });

  it('are the same in all the layers that say that string', () => {
    const read = file({
      layers: ['a', 'b'].map((id) => layer({ id, words, says: fixed('home.hi') })),
      strings: { 'home.hi': { en: words } },
    });
    const next = after(read, setPieces(read, read.layers.get('a')!, fixed('home.hi').text, [jane]));
    expect(textOf(next, 'b')?.pieces).toEqual([jane]);
  });
});

describe('a text that changes with the number', () => {
  it('keeps what it said, and goes back to one text', () => {
    const read = file({ strings: { seats: { en: '{count} seats', es: '{count} plazas' } } });
    const plural = after(read, setPlural(read, 'seats', true));
    expect(plural.strings.seats.es).toEqual({ one: '', other: '{count} plazas' });
    expect(after(plural, setPlural(plural, 'seats', false)).strings).toEqual(read.strings);
  });
});
