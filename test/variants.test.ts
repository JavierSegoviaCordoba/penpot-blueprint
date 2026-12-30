import { describe, expect, it } from 'vitest';
import { rules } from '../src/cli/rules';
import { encodePart, type Variants } from '../src/format';
import { seenOf } from '../src/model/file';
import { problemsOf } from '../src/model/problems';
import { propertiesOf } from '../src/model/variants';
import { after, file, layer } from './files';

const all = ['checked = yes', 'checked = no', 'state = normal', 'state = disabled', 'tone = soft'];
const chip = (variants: Variants, has = all) =>
  layer({
    id: 'chip',
    name: 'Chip',
    component: 'Chip',
    root: true,
    screen: null,
    variants: has,
    says: { variants },
  });
const read = (variants: Variants, has?: string[]) => file({ layers: [chip(variants, has)] });

/** What the chip says after each one of the answers. */
const answers = (variants: Variants) => {
  const before = read(variants);
  const [problem] = problemsOf(before);
  return (problem.proposals ?? []).map(({ label, writes }) => {
    const next = after(before, writes);
    return [label, seenOf(next, next.layers.get('chip')!).data.variants];
  });
};

it('the properties of a component have their values', () => {
  expect([...propertiesOf(['size = big', 'size = small', 'tone = a = b'])]).toEqual([
    ['size', ['big', 'small']],
    ['tone', ['a = b']],
  ]);
});

describe('what is said of the variants', () => {
  it('has nothing to fix when the component has them, or when nothing is said', () => {
    const said = { selected: 'checked = yes', disabled: 'state = disabled', chosenByApp: ['tone'] };
    expect(problemsOf(read(said))).toEqual([]);
    expect(problemsOf(read({}))).toEqual([]);
  });

  it('is fixed alone when the name is only written in another way', () => {
    const said = { selected: 'Checked=yes', chosenByApp: ['Tone', 'state'] };
    const before = read(said);
    const [problem, ...more] = problemsOf(before);
    expect(more).toEqual([]);
    expect(problem).toMatchObject({ where: 'Chip', detail: '“Checked=yes”, “Tone”' });
    expect(problem.autoFix?.label).toBe('Use checked = yes, tone');
    const next = after(before, problem.autoFix!.writes);
    expect(problemsOf(next)).toEqual([]);
    expect(seenOf(next, next.layers.get('chip')!).data.variants).toEqual({
      selected: 'checked = yes',
      chosenByApp: ['tone', 'state'],
    });
  });

  it('is of a person when the value has another name, with the ones of its property', () => {
    expect(answers({ selected: 'checked = on', disabled: 'state = disabled' })).toEqual([
      ['Chosen: checked = yes', { selected: 'checked = yes', disabled: 'state = disabled' }],
      ['Chosen: checked = no', { selected: 'checked = no', disabled: 'state = disabled' }],
    ]);
  });

  it('is of a person when the property has another name, also with only one answer', () => {
    expect(problemsOf(read({ disabled: 'status = disabled' }))[0].autoFix).toBeUndefined();
    expect(answers({ disabled: 'status = disabled' })).toEqual([
      ["Can't be used: state = disabled", { disabled: 'state = disabled' }],
    ]);
  });

  it('can leave out a property that is gone', () => {
    expect(answers({ chosenByApp: ['tone', 'size'] })).toEqual([
      ['Leave out size', { chosenByApp: ['tone'] }],
    ]);
    expect(answers({ chosenByApp: ['size'] })).toEqual([['Leave out size', {}]]);
  });

  it('is wrong in a component that has no variants any more', () => {
    const [problem] = problemsOf(read({ selected: 'checked = yes' }, []));
    expect(problem.rule).toBe('variant-is-gone');
    expect(problem.proposals).toEqual([]);
  });

  it('is asked in the component, and its copies have it', () => {
    const said = { selected: 'checked = on' };
    const data = { variants: encodePart('chip', said) };
    const copy = layer({ id: 'copy', component: 'Chip', root: true, origins: ['chip'], data });
    const both = file({ layers: [chip(said), copy] });
    expect(problemsOf(both).map(({ layers }) => layers)).toEqual([['chip']]);
    expect(seenOf(both, both.layers.get('copy')!).data.variants).toEqual(said);
  });

  it('is told by the command line too', () => {
    const [fault] = rules.flatMap((rule) => rule.find(read({ selected: 'Checked = yes' })));
    expect(fault.problem).toBe('Variants that are not in the component: “Checked = yes”');
    expect(fault.autoFix?.ops).toEqual([
      expect.objectContaining({
        id: 'chip',
        key: 'variants',
        value: encodePart('chip', { selected: 'checked = yes' }),
      }),
    ]);
  });
});
