import { type Click, type Role, roles, type ScreenOf } from '../../format';
import type { File } from '../../model/file';
import { setPart } from '../../model/writes';
import { opsOf } from '../data';
import { type BlueprintCommand, type BlueprintContext, said, targetOf } from './command';

const kinds = ['screen', 'action', 'link', 'outside', 'missing'];

export const click: BlueprintCommand = {
  args: '<file> <layer>',
  summary: 'what a click on that layer does',
  options: {
    screen: ['name', 'goes to that screen, by the name of its board or its id'],
    action: ['words', 'does that: "Saves the changes and goes back"'],
    link: ['address', 'opens that web'],
    outside: ['name', 'leaves the app to there: "Help center"'],
    back: ['name', 'with --outside, the screen that it comes back to'],
    missing: ['name', 'goes to a screen that is not drawn yet'],
    as: ['role', `what is clicked: ${roles.join(', ')}`],
  },
  writes: true,
  async run(c, [name, of]) {
    const given = kinds.filter((option) => said(c, option) !== undefined);
    if (given.length !== 1) {
      return c.refuse(`say one of ${kinds.map((kind) => `--${kind}`).join(', ')}`);
    }
    if (said(c, 'back') !== undefined && given[0] !== 'outside') {
      return c.refuse('--back is only for --outside');
    }
    const role = said(c, 'as') as Role | undefined;
    if (role && !roles.includes(role)) return c.refuse(`--as is one of ${roles.join(', ')}`);
    const { id, file, layer } = await targetOf(c, name, of);
    const click = { ...clickOf(c, file), ...(role && role !== 'button' && { as: role }) };
    return c.write(id, opsOf(setPart(layer, 'click', click)));
  },
};

function clickOf(c: BlueprintContext, file: File): Click {
  const [description, url] = [said(c, 'action'), said(c, 'link')];
  if (description !== undefined) return { kind: 'action', description };
  if (url !== undefined) return { kind: 'link', url };
  const [outside, back, missing] = [said(c, 'outside'), said(c, 'back'), said(c, 'missing')];
  if (outside !== undefined) {
    return {
      kind: 'outside',
      name: outside,
      ...(back !== undefined && { back: screenOf(c, file, back) }),
    };
  }
  if (missing !== undefined) return { kind: 'missing', ...(missing && { name: missing }) };
  return { kind: 'screen', ...screenOf(c, file, said(c, 'screen')!) };
}

/** A screen of this file, or of another one, by its name or its id. */
function screenOf(c: BlueprintContext, file: File, screen: string): ScreenOf {
  const found = [...file.boards, ...file.undecided].filter(
    ({ id, name }) => id === screen || name === screen,
  );
  if (found.length === 1) return { id: found[0].id, name: found[0].name };
  if (!found.length) {
    const far = [...file.elsewhere].filter(([id, one]) => id === screen || one.name === screen);
    if (far.length === 1) {
      const [id, one] = far[0];
      return { id, name: one.name, file: one.file };
    }
    if (!far.length) return c.refuse(`there is no screen "${screen}"`);
    return c.refuse(
      `"${screen}" can be ${far.length} screens; say its id`,
      far.map(([id, one]) => `  ${id}  ${one.fileName} > ${one.page} > ${one.name}`),
    );
  }
  return c.refuse(
    `"${screen}" can be ${found.length} screens; say its id`,
    found.map((board) => `  ${board.id}  ${board.page} > ${board.name}, ${board.width} wide`),
  );
}
