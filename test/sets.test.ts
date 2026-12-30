import type { Shape } from '@penpot/plugin-types';
import { expect, it } from 'vitest';
import { readLayer } from '../src/plugin/layer';
import { Origins } from '../src/plugin/origins';

const place = { path: [], screen: null, component: 'Chip', hidden: false };
const shape = (isMain: boolean, component: object | null) =>
  ({
    id: 'a',
    name: 'Chip',
    type: 'board',
    children: [],
    interactions: [],
    isComponentRoot: () => true,
    isComponentMainInstance: () => isMain,
    isComponentInstance: () => false,
    componentRefShape: () => null,
    component: () => component,
    getSharedPluginDataKeys: () => [],
  }) as unknown as Shape;
const read = (one: Shape) => {
  const { variants, set } = readLayer(one, place, new Origins());
  return { variants, set };
};

it('a variant knows the board of all of them, and what they are', () => {
  const variants = { id: 'set', properties: ['on'], currentValues: () => ['yes', 'no'] };
  const component = { isVariant: () => true, variants };
  expect(read(shape(true, component))).toEqual({ variants: ['on = yes', 'on = no'], set: 'set' });
  expect(read(shape(false, component))).toEqual({ variants: [], set: '' });
  expect(read(shape(true, { isVariant: () => false }))).toEqual({ variants: [], set: '' });
});
