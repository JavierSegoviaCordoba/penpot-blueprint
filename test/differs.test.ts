import { describe, expect, it } from 'vitest';
import type { LayerData, Variants } from '../src/format';
import { say, unsay } from '../src/model/component';
import type { File } from '../src/model/file';
import { seenOf } from '../src/model/file';
import { autoFixesOf, problemsOf } from '../src/model/problems';
import { after, file, layer } from './files';

const variants = ['checked = yes', 'checked = no', 'tone = soft'];
/** A component with a variant for each thing that is said. */
const chip = (...says: LayerData[]) =>
  file({
    layers: says.map((one, index) =>
      layer({
        id: `v${index}`,
        name: 'Chip',
        component: 'Chip',
        root: true,
        screen: null,
        set: 'chip',
        variants,
        says: one,
      }),
    ),
  });
const saying = (...said: (Variants | undefined)[]) =>
  chip(...said.map((one) => (one ? { variants: one } : {})));
const saidIn = (read: File) =>
  [...read.layers.values()].map((one) => seenOf(read, one).data.variants);
const yes = { selected: 'checked = yes' };
const no = { selected: 'checked = no' };

describe('what is said of all the variants', () => {
  it('is written and taken away in all of them, and only that', () => {
    const read = saying(undefined, undefined);
    const one = read.layers.get('v1')!;
    const next = after(read, say(read, one, 'variants', yes));
    expect(saidIn(next)).toEqual([yes, yes]);
    expect(problemsOf(next)).toEqual([]);
    expect(saidIn(after(next, unsay(next, one, 'variants')))).toEqual([undefined, undefined]);
    const click = { kind: 'undecided' as const };
    expect(say(read, one, 'click', click).map(({ target }) => target)).toEqual(['v1']);
  });

  it('is of a copy alone when it is said there', () => {
    const copy = layer({ id: 'copy', root: true, set: '', origins: ['v0'] });
    const read = file({ layers: [...saying(yes, yes).raw.layers, copy] });
    const writes = say(read, read.layers.get('copy')!, 'variants', no);
    expect(writes.map(({ target }) => target)).toEqual(['copy']);
  });

  it('is fixed alone when the others say nothing', () => {
    const read = saying({}, yes, undefined);
    const problems = problemsOf(read);
    expect(problems.map(({ rule, layers }) => [rule, layers])).toEqual([
      ['variants-differ', ['v0', 'v1', 'v2']],
    ]);
    expect(saidIn(after(read, autoFixesOf(problems)))).toEqual([yes, yes, yes]);
  });

  it('is of a person when they say different things', () => {
    const read = saying(yes, no, undefined);
    const [problem, ...more] = problemsOf(read);
    expect(more).toEqual([]);
    expect(problem.autoFix).toBeUndefined();
    expect(problem.proposals?.map(({ label }) => label)).toEqual([
      'Say in all: chosen with checked = yes',
      'Say in all: chosen with checked = no',
    ]);
    expect(saidIn(after(read, problem.proposals![1].writes))).toEqual([no, no, no]);
  });

  it('is the same in another order', () => {
    const [a, b] = [
      ['tone', 'checked'],
      ['checked', 'tone'],
    ];
    expect(problemsOf(saying({ chosenByApp: a }, { chosenByApp: b }))).toEqual([]);
  });

  it('does not spread a name that is gone, and ends right', () => {
    let read = saying({ selected: 'Checked=yes' }, undefined);
    for (let step = 0; step < 2; step++) read = after(read, autoFixesOf(problemsOf(read)));
    expect(saidIn(read)).toEqual([yes, yes]);
    expect(problemsOf(read)).toEqual([]);
  });

  it('is one problem, with one answer for all, when a name is gone', () => {
    const read = saying({ selected: 'Checked=yes' }, { selected: 'Checked=yes' });
    const problems = problemsOf(read);
    expect(problems.map(({ layers }) => layers)).toEqual([['v0', 'v1']]);
    expect(saidIn(after(read, autoFixesOf(problems)))).toEqual([yes, yes]);
  });
});

describe('the rest of what a component is', () => {
  const field = { type: 'choice' as const };
  const fieldsIn = (read: File) =>
    [...read.layers.values()].map((one) => seenOf(read, one).data.field ?? undefined);

  it('is asked to a person when only some variants say it: in all, or in none', () => {
    const read = chip({ field }, {}, {});
    const [problem, ...more] = problemsOf(read);
    expect(more).toEqual([]);
    expect(problem).toMatchObject({
      title: 'Chip: field',
      detail: '2 of its 3 variants say nothing',
    });
    expect(problem.autoFix).toBeUndefined();
    const [inAll, inNone] = problem.proposals!;
    expect([inAll.label, inNone.label]).toEqual(['Say in all: type choice', 'In none']);
    expect(fieldsIn(after(read, inAll.writes))).toEqual([field, field, field]);
    expect(fieldsIn(after(read, inNone.writes))).toEqual([undefined, undefined, undefined]);
  });

  it('is said at once in all of them', () => {
    const read = chip({}, {});
    const next = after(read, say(read, read.layers.get('v0')!, 'field', field));
    expect(fieldsIn(next)).toEqual([field, field]);
    expect(problemsOf(next)).toEqual([]);
  });

  it('is not its click, but the variants that have it are clicked in the same way', () => {
    const [tab, button] = [
      { kind: 'undecided', as: 'tab' } as const,
      { kind: 'undecided' } as const,
    ];
    expect(problemsOf(chip({ click: tab }, {}))).toEqual([]);
    const read = chip({ click: tab }, { click: button }, {});
    const [problem] = problemsOf(read);
    expect(problem).toMatchObject({ rule: 'variants-clicked-differently', layers: ['v0', 'v1'] });
    expect(problemsOf(after(read, problem.proposals![0].writes))).toEqual([]);
  });
});

describe('the variants of a field and the responsive one', () => {
  it('are told when they are gone, each part by itself', () => {
    const field = {
      type: 'text' as const,
      focusedVariant: 'checked = on',
      errorVariant: 'x = no',
      error: 'help',
    };
    const read = chip({ field, responsive: { variant: 'Tone=soft' } });
    const problems = problemsOf(read);
    expect(problems.map(({ id }) => id)).toEqual([
      'variant-is-gone v0 field',
      'variant-is-gone v0 responsive',
    ]);
    expect(problems[0].proposals?.map(({ label }) => label)).toEqual([
      'While writing: checked = yes',
      'While writing: checked = no',
      'With an error: checked = no',
    ]);
    const next = after(read, [...problems[0].proposals![0].writes, ...autoFixesOf(problems)]);
    const { data } = seenOf(next, next.layers.get('v0')!);
    expect(data.field).toEqual({ ...field, focusedVariant: 'checked = yes' });
    expect(data.responsive).toEqual({ variant: 'tone = soft' });
  });

  it('are asked in a copy that says its own field, if its component is here', () => {
    const says = { field: { type: 'text' as const, focusedVariant: 'checked = on' } };
    const copies = ['v0', 'far'].map((of) => layer({ id: `of ${of}`, origins: [of], says }));
    const read = file({ layers: [...chip({}).raw.layers, ...copies] });
    expect(problemsOf(read).map(({ layers }) => layers)).toEqual([['of v0']]);
  });
});
