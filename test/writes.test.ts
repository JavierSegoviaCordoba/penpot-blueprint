import { describe, expect, it } from 'vitest';
import { seenOf, usesOf } from '../src/model/file';
import { suggestKey } from '../src/model/keys';
import { chooseKey, mergeKeys, renameKey, setPart } from '../src/model/writes';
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
