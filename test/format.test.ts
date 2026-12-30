import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import cases from '../docs/format.cases.json';
import { type Part, partNames, partSchemas } from '../src/format';

interface Case {
  part: string;
  value: unknown;
  wrong?: boolean;
}
const all: Case[] = cases;
const schemaOf = (part: Part) => z.toJSONSchema(partSchemas[part]);

/** Everything that a value can have, as `keyboard.enter=next`. */
function possible(schema: unknown, path: string): string[] {
  if (Array.isArray(schema)) return schema.flatMap((one) => possible(one, path));
  if (!schema || typeof schema !== 'object') return [];
  const { properties, propertyNames, additionalProperties, items, anyOf, oneOf } =
    schema as z.core.JSONSchema.JSONSchema;
  const { enum: values, const: only } = schema as z.core.JSONSchema.JSONSchema;
  return [
    ...(values ?? (only === undefined ? [] : [only])).map((value) => `${path}=${value}`),
    ...Object.entries(properties ?? {}).flatMap(([key, one]) => [
      `${path}.${key}`,
      ...possible(one, `${path}.${key}`),
    ]),
    ...possible(propertyNames, `${path}.*`),
    ...possible(additionalProperties, `${path}.*`),
    ...possible([items, anyOf ?? [], oneOf ?? []].flat(), path),
  ];
}

/** Everything that a value has, in the same way. */
function had(value: unknown, path: string, keysAreValues: Set<string>): string[] {
  if (Array.isArray(value)) return value.flatMap((one) => had(one, path, keysAreValues));
  if (typeof value !== 'object' || value === null) return [`${path}=${value}`];
  return Object.entries(value).flatMap(([key, one]) => {
    const isFree = keysAreValues.has(path);
    const at = isFree ? `${path}.*` : `${path}.${key}`;
    return [...(isFree ? [`${at}=${key}`] : [at]), ...had(one, at, keysAreValues)];
  });
}

describe('the cases of the format, that other readers check too', () => {
  it.each(all)('$part $value', ({ part, value, wrong = false }) => {
    expect(partSchemas[part as Part].safeParse(value).success).toBe(!wrong);
  });

  it('have everything that a layer can say', () => {
    const wanted = partNames.flatMap((part) => possible(schemaOf(part), part));
    const free = new Set(['keyboard.keys']);
    const right = all.filter(({ wrong }) => !wrong);
    const there = new Set(right.flatMap(({ part, value }) => had(value, part, free)));
    expect(wanted.filter((one) => !there.has(one))).toEqual([]);
    expect(partNames.filter((part) => !all.some((one) => one.part === part && one.wrong))).toEqual(
      [],
    );
  });
});

it('is a JSON Schema too', async () => {
  const parts = z.strictObject(partSchemas).partial();
  const schema = JSON.stringify(z.toJSONSchema(parts), null, 2);
  await expect(`${schema}\n`).toMatchFileSnapshot('../docs/format.schema.json');
});
