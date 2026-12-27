import { type Click, type Role, roles } from '../../format';
import type { File } from '../../model/file';
import { setPart } from '../../model/writes';
import { opsOf } from '../data';
import { type BlueprintCommand, type BlueprintContext, said, targetOf } from './command';

export const click: BlueprintCommand = {
  args: '<file> <layer>',
  summary: 'what a click on that layer does',
  options: {
    screen: ['name', 'goes to that screen, by the name of its board or its id'],
    action: ['words', 'does that: "Saves the changes and goes back"'],
    link: ['address', 'opens that web'],
    as: ['role', `what is clicked: ${roles.join(', ')}`],
  },
  writes: true,
  async run(c, [name, of]) {
    const given = ['screen', 'action', 'link'].filter((option) => said(c, option) !== undefined);
    if (given.length !== 1) return c.refuse('say one of --screen, --action or --link');
    const role = said(c, 'as') as Role | undefined;
    if (role && !roles.includes(role)) return c.refuse(`--as is one of ${roles.join(', ')}`);
    const { id, file, layer } = await targetOf(c, name, of);
    const click = { ...clickOf(c, file), ...(role && role !== 'button' && { as: role }) };
    return c.write(id, opsOf(setPart(layer, 'click', click)));
  },
};

function clickOf(c: BlueprintContext, file: File): Click {
  const [screen, description, url] = [said(c, 'screen'), said(c, 'action'), said(c, 'link')];
  if (description !== undefined) return { kind: 'action', description };
  if (url !== undefined) return { kind: 'link', url };
  const found = file.boards.filter(({ id, name }) => id === screen || name === screen);
  if (found.length === 1) return { kind: 'screen', id: found[0].id, name: found[0].name };
  if (!found.length) {
    const far = [...file.elsewhere].filter(([id, one]) => id === screen || one.name === screen);
    if (far.length === 1) {
      const [id, one] = far[0];
      return { kind: 'screen', id, name: one.name, file: one.file };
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
