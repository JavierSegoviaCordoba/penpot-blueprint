import { dataOf, eachLayer, whereIs } from './problem';

export const undecidedClicks = eachLayer('Clicks that do nothing', (file, layer) => {
  const { click } = dataOf(file, layer);
  if (!click) return;
  const empty =
    click.kind === 'undecided' ||
    (click.kind === 'screen' && !click.id) ||
    (click.kind === 'action' && !click.description.trim()) ||
    (click.kind === 'link' && !click.url.trim());
  return empty ? {} : undefined;
});

export const clicksToNowhere = eachLayer('Clicks to a screen that is gone', (file, layer) => {
  const { click } = dataOf(file, layer);
  if (click?.kind !== 'screen' || !click.id) return;
  if (file.boards.some((board) => board.id === click.id)) return;
  return { detail: `${whereIs(file, layer)}: ${click.name}` };
});
