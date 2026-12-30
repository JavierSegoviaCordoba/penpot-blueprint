import { describe, expect, it, vi } from 'vitest';
import type { Operation } from '../src/cli/api';
import { commands } from '../src/cli/commands';
import type { BlueprintContext } from '../src/cli/commands/command';
import { check, marks, opsOf } from '../src/cli/data';
import { rules } from '../src/cli/rules';
import { textsIn } from '../src/cli/translations';
import { encodePart } from '../src/format';
import { documentOf, writesTo } from '../src/model/document';
import type { File } from '../src/model/file';
import { rules as inTheWindow } from '../src/model/problems';
import { after, file, layer } from './files';

const id = '3f1c0000-0000-8000-8000-00000040cbdd';
const pay = { kind: 'screen' as const, id: 'pay', name: 'Payment' };

describe('the JSON', () => {
  const read = file({
    layers: [
      layer({ id: 'a', says: { scroll: 'vertical', click: pay } }),
      layer({ id: 'b', words: 'Pay now', says: { text: { kind: 'fixed', key: 'pay' } } }),
    ],
    strings: { pay: { en: 'Pay now' }, old: { en: 'Old' } },
  });

  it('comes back without any change', () => {
    const document = JSON.parse(JSON.stringify(documentOf(read)));
    expect(writesTo(read, document, true)).toEqual([]);
  });

  it('leaves each layer and each string that it has as there, and the others as they are', () => {
    const document = documentOf(read);
    document.layers = { a: { click: null } };
    document.strings = { pay: { en: 'Pay now', es: 'Pagar ahora' } };
    const next = documentOf(after(read, writesTo(read, document)));
    expect(next.layers.a).toEqual({ click: null });
    expect(next.layers.b).toEqual(documentOf(read).layers.b);
    expect(next.strings.old).toEqual({ en: 'Old' });
    expect(next.strings.pay.es).toBe('Pagar ahora');
  });

  it('is the whole file when that is what is asked', () => {
    const document = { ...documentOf(read), layers: {}, strings: {} };
    expect(documentOf(after(read, writesTo(read, document, true)))).toEqual(document);
  });
});

describe('what penpot-cli writes', () => {
  it.each([
    ['a part of a layer', { in: 'layer', id, key: 'scroll', value: encodePart(id, 'vertical') }],
    ['a string', { in: 'file', key: 'string:pay', value: '{"en":"Pay now"}' }],
    ...Object.entries(marks()).map(([key, value]) => [key, { in: 'file', key, value }] as const),
  ] as const)('is right: %s', (_, datum) => {
    expect(check(datum)).toBeUndefined();
  });

  it.each([
    [
      'a value that is none of its own',
      { in: 'layer', id, key: 'scroll', value: encodePart(id, 'up') },
    ],
    [
      'the id of another layer',
      { in: 'layer', id, key: 'scroll', value: encodePart('x', 'vertical') },
    ],
    ['a part that nobody knows', { in: 'layer', id, key: 'colour', value: encodePart(id, 'red') }],
    ['a string that is not JSON', { in: 'file', key: 'string:pay', value: 'Pay now' }],
    ['a key that nobody knows', { in: 'file', key: 'strings', value: '{}' }],
    ['a page', { in: 'page', id, key: 'scroll', value: '"vertical"' }],
  ] as const)('is refused: %s', (_, datum) => {
    expect(check(datum)).toBeTruthy();
  });
});

describe('the rules', () => {
  const room = { tooLong: 'wrap' as const };
  const lost = { text: { kind: 'fixed' as const, key: 'gone' }, room };

  it('are the ones of the window', () => {
    expect(rules.map((rule) => rule.id)).toEqual(inTheWindow.map((rule) => rule.id));
  });

  it('say where it is, and write the same as the button', () => {
    const read = file({
      layers: [layer({ id: 'a', name: 'title', words: 'Trips', path: ['Home'], says: lost })],
    });
    const [fault, ...more] = rules.flatMap((rule) => rule.find(read));
    expect(more).toEqual([]);
    expect(fault.layer).toEqual({ id: 'a', name: 'title', path: 'Home > title', page: 'App' });
    expect(fault.problem).toBe('Texts whose key is gone: “Trips”: gone');
    expect(fault.autoFix?.ops).toEqual([
      expect.objectContaining({ key: 'string:gone', value: '{"en":"Trips"}' }),
    ]);
  });

  it('ask nothing to a file where nobody has used Blueprint', () => {
    const read = file({ layers: [layer({ id: 'a', words: 'Trips' })] });
    read.raw.data = {};
    expect(rules.flatMap((rule) => rule.find(read))).toEqual([]);
  });
});

/** A command, over a file that is not in Penpot. */
async function run(
  read: File,
  name: keyof typeof commands,
  args: string[],
  options: BlueprintContext['options'] = {},
) {
  let written: Operation[] = [];
  const context: BlueprintContext = {
    options,
    dry: false,
    json: false,
    say: vi.fn(),
    table: vi.fn(),
    refuse: (message) => {
      throw new Error(message);
    },
    file: async () => 'file',
    layer: async (_, of) => of,
    read: async () => read,
    write: async (_, ops) => {
      written = ops;
      return 0;
    },
  };
  await commands[name].run(context, args);
  const writes = written.map(({ id: target = 'file', key, value, was = null }) => {
    const { data } = target === 'file' ? read.raw : read.layers.get(target)!;
    expect(was).toBe(data[key] || null);
    return { target, key, value, was };
  });
  expect(opsOf(writes)).toEqual(written);
  return documentOf(after(read, writes));
}

describe('the commands', () => {
  const read = file({
    layers: [
      layer({ id: 'home', name: 'Home' }),
      layer({ id: 'button' }),
      layer({ id: 'label', words: 'Pay now' }),
    ],
    strings: { trips: { en: 'Trips' } },
  });

  it('say where a click goes', async () => {
    const next = await run(read, 'click', ['Trips', 'button'], { screen: 'Payment' });
    expect(next.layers.button.click).toEqual(pay);
    await expect(run(read, 'click', ['Trips', 'button'], { screen: 'Nowhere' })).rejects.toThrow(
      'there is no screen "Nowhere"',
    );
    await expect(run(read, 'click', ['Trips', 'button'])).rejects.toThrow('say one of');
  });

  it('say that a click leaves the app, or goes to what is not drawn', async () => {
    const out = await run(read, 'click', ['Trips', 'button'], {
      outside: 'Help center',
      back: 'Payment',
      as: 'tab',
    });
    expect(out.layers.button.click).toEqual({
      kind: 'outside',
      name: 'Help center',
      back: { id: 'pay', name: 'Payment' },
      as: 'tab',
    });
    const missing = await run(read, 'click', ['Trips', 'button'], { missing: 'Refunds' });
    expect(missing.layers.button.click).toEqual({ kind: 'missing', name: 'Refunds' });
    await expect(
      run(read, 'click', ['Trips', 'button'], { missing: 'Refunds', back: 'Payment' }),
    ).rejects.toThrow('--back');
  });

  it('say that the app chooses a text, and keep it with another key', async () => {
    const chosen = await run(read, 'text', ['Trips', 'label'], { chosen: true, key: 'status' });
    const text = { kind: 'fixed', key: 'status', chosen: true };
    expect(chosen.layers.label.text).toEqual(text);
    const label = layer({ id: 'label', words: 'Pay now', says: { text: text as never } });
    const next = await run(file({ layers: [label] }), 'text', ['Trips', 'label'], { key: 'paid' });
    expect(next.layers.label.text).toEqual({ ...text, key: 'paid' });
    await expect(
      run(read, 'text', ['Trips', 'label'], { chosen: true, data: 'price' }),
    ).rejects.toThrow('--data is alone');
  });

  it('give a key to a text, or make it data', async () => {
    const fixed = await run(read, 'text', ['Trips', 'label']);
    expect(fixed.layers.label.text).toEqual({ kind: 'fixed', key: 'home.pay_now' });
    expect(fixed.strings['home.pay_now']).toEqual({ en: 'Pay now' });
    const data = await run(read, 'text', ['Trips', 'label'], { data: 'price' });
    expect(data.layers.label.text).toEqual({ kind: 'data', name: 'price' });
    await expect(run(read, 'text', ['Trips', 'button'])).rejects.toThrow('is not a text');
  });

  it('say that the data is a number, and keep it with another name', async () => {
    const count = await run(read, 'text', ['Trips', 'label'], { data: 'count', number: true });
    const text = { kind: 'data' as const, name: 'count', number: true as const };
    expect(count.layers.label.text).toEqual(text);
    const label = layer({ id: 'label', words: '3', says: { text } });
    const next = await run(file({ layers: [label] }), 'text', ['Trips', 'label'], {
      data: 'seats',
    });
    expect(next.layers.label.text).toEqual({ ...text, name: 'seats' });
    await expect(run(read, 'text', ['Trips', 'label'], { number: true })).rejects.toThrow('--data');
  });

  it('translate', async () => {
    const next = await run(read, 'translate', ['Trips', 'trips', 'es', 'Viajes']);
    expect(next.strings.trips).toEqual({ en: 'Trips', es: 'Viajes' });
    const forms = '{"one":"{n} viaje","other":"{n} viajes"}';
    const plural = await run(read, 'translate', ['Trips', 'trips', 'es', forms]);
    expect(plural.strings.trips.es).toEqual(JSON.parse(forms));
    await expect(run(read, 'translate', ['Trips', 'trips', 'fr', 'Voyages'])).rejects.toThrow('fr');
  });

  it('set any part, and take it away', async () => {
    const set = await run(read, 'set', ['Trips', 'button', 'scroll', 'vertical']);
    expect(set.layers.button).toEqual({ scroll: 'vertical' });
    const none = await run(read, 'set', ['Trips', 'button', 'click', 'null']);
    expect(none.layers.button).toEqual({ click: null });
    await expect(run(read, 'set', ['Trips', 'button', 'scroll', 'up'])).rejects.toThrow('scroll');
    await expect(run(read, 'set', ['Trips', 'button', 'colour', '1'])).rejects.toThrow('no part');
  });

  it('set what is of a whole component in all its variants, and take it away', async () => {
    const variant = { root: true, screen: null, set: 'chip', variants: ['on = yes', 'on = no'] };
    const chip = file({ layers: ['yes', 'no'].map((one) => layer({ id: one, ...variant })) });
    const next = await run(chip, 'set', ['Trips', 'no', 'variants', '{"selected":"on = yes"}']);
    const variants = { selected: 'on = yes' };
    expect(next.layers).toEqual({ yes: { variants }, no: { variants } });
    const said = file({
      layers: ['yes', 'no'].map((one) => layer({ id: one, ...variant, says: { variants } })),
    });
    const none = await run(said, 'set', ['Trips', 'no', 'variants'], { reset: true });
    expect(none.layers).toEqual({});
  });

  it('list the screens in the library, without the boards that are not', async () => {
    const notes = layer({ id: 'pay', name: 'Payment', screen: 'pay', says: { screen: null } });
    const shop = file({ layers: [layer({ id: 'home', name: 'Home' }), notes] });
    const entry = { name: 'Payment', file: 'file', fileName: 'Trips', page: 'App' };
    shop.raw.data['screen:pay'] = JSON.stringify(entry);
    const written: Operation[] = [];
    const context = {
      options: {},
      file: async () => 'file',
      read: async () => shop,
      write: async (_: string, ops: Operation[]) => written.push(...ops) && 0,
    };
    await commands.screens.run(context as never, ['Library', 'Trips']);
    expect(written.map(({ key, value }) => [key, value && JSON.parse(value).name])).toEqual([
      ['screen:home', 'Home'],
      ['screen:pay', null],
    ]);
    await expect(run(shop, 'click', ['Trips', 'home'], { screen: 'Payment' })).rejects.toThrow(
      'there is no screen "Payment"',
    );
    await expect(run(shop, 'state', ['Trips', 'pay', 'Empty'])).rejects.toThrow('not a screen');
  });

  it('say the state of a screen', async () => {
    const next = await run(read, 'state', ['Trips', 'home', 'Empty'], { of: 'Trips' });
    expect(next.layers.home.screen).toEqual({
      name: 'Trips',
      size: 'narrow',
      opens: 'page',
      state: 'Empty',
    });
    await expect(run(read, 'state', ['Trips', 'button', 'Empty'])).rejects.toThrow('not a screen');
  });
});

it('the pictures in a language have the words of each text, or why it has none', () => {
  const read = file({
    layers: [
      layer({ id: 'a', words: 'Pay now', says: { text: { kind: 'fixed', key: 'pay' } } }),
      layer({ id: 'b', words: 'Help', says: { text: { kind: 'fixed', key: 'help' } } }),
    ],
    strings: { pay: { en: 'Pay now', es: 'Pagar ahora' }, help: { en: 'Help' } },
  });
  expect(textsIn(read, 'es')).toEqual([
    { id: 'a', runs: [{ text: 'Pagar ahora', like: 0 }] },
    { id: 'b', left: 'without a translation' },
  ]);
});
