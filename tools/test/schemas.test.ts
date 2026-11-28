import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { REPO_ROOT } from '../src/repo-files.ts';

// The JSON Schemas of the registers and manifests (order W0-04, step 6): an editor checks and
// completes `registry/names.json` and `registry/owners.json` with them, and the other two describe
// the parts of a manifest that are data. The code (tools/src/names.ts, ownership.ts) stays the
// authority; here the registers must fit their schemas and a broken copy must not.

const read = (path: string): unknown => JSON.parse(readFileSync(join(REPO_ROOT, path), 'utf8'));
const clone = <T>(value: T): T => structuredClone(value);
/** The entry at a position, or a failure of the test: a copy to break needs something to break. */
function at<T>(list: readonly T[], index: number): T {
  const found = list[index];
  if (found === undefined) {
    throw new Error(`no entry at ${index}`);
  }
  return found;
}
/** An order of the register, to break. */
function order(owners: { orders: Record<string, Record<string, unknown>> }, id: string) {
  const found = owners.orders[id];
  if (found === undefined) {
    throw new Error(`no order ${id}`);
  }
  return found;
}

const schemaOf = (name: string) =>
  z.fromJSONSchema(
    read(`registry/schemas/${name}.schema.json`) as Parameters<typeof z.fromJSONSchema>[0],
  );

describe('the register of names', () => {
  const schema = schemaOf('names');
  const names = read('registry/names.json') as { names: Record<string, unknown>[] };

  it('refers to its schema, and the schema exists', () => {
    expect((names as Record<string, unknown>).$schema).toBe('schemas/names.schema.json');
    expect(() => read('registry/schemas/names.schema.json')).not.toThrow();
  });

  it('fits it', () => {
    expect(schema.safeParse(names).success).toBe(true);
  });

  it.each([
    ['an unknown field', (copy: typeof names) => ((copy as Record<string, unknown>).extra = 1)],
    ['an unknown kind', (copy: typeof names) => (at(copy.names, 0).kind = 'thing')],
    [
      'a name that has not the form of its kind',
      (copy: typeof names) => (at(copy.names, 0).name = 'core'),
    ],
    [
      'a table with a capital',
      (copy: typeof names) =>
        copy.names.push({ kind: 'table', name: 'Orders', owner: 'platform', status: 'active' }),
    ],
    ['an owner nobody knows', (copy: typeof names) => (at(copy.names, 0).owner = 'everyone')],
    ['a status that is none', (copy: typeof names) => (at(copy.names, 0).status = 'gone')],
    ['an entry without a status', (copy: typeof names) => delete at(copy.names, 0).status],
    [
      'a version that is not 1',
      (copy: typeof names) => ((copy as Record<string, unknown>).version = 2),
    ],
  ])('refuses a copy with %s', (_what, change) => {
    const copy = clone(names);
    change(copy);
    expect(schema.safeParse(copy).success).toBe(false);
  });
});

describe('the register of owners', () => {
  const schema = schemaOf('owners');
  const owners = read('registry/owners.json') as {
    owners: Record<string, unknown>[];
    orders: Record<string, Record<string, unknown>>;
  };

  it('refers to its schema and fits it', () => {
    expect((owners as Record<string, unknown>).$schema).toBe('schemas/owners.schema.json');
    expect(schema.safeParse(owners).success).toBe(true);
  });

  it.each([
    ['an unknown field', (copy: typeof owners) => ((copy as Record<string, unknown>).extra = 1)],
    ['an owner nobody knows', (copy: typeof owners) => (at(copy.owners, 0).owner = 'nobody')],
    ['an empty pattern', (copy: typeof owners) => (at(copy.owners, 0).pattern = '')],
    [
      'an order with an unknown role',
      (copy: typeof owners) => (order(copy, 'W0-04').role = 'boss'),
    ],
    ['an order without write patterns', (copy: typeof owners) => delete order(copy, 'W0-04').write],
    [
      'an order id with a space',
      (copy: typeof owners) => (copy.orders['W 9'] = { role: 'platform', write: [] }),
    ],
  ])('refuses a copy with %s', (_what, change) => {
    const copy = clone(owners);
    change(copy);
    expect(schema.safeParse(copy).success).toBe(false);
  });
});

describe('the schemas of the manifests', () => {
  it('exist as JSON Schema 2020-12 documents that zod can read', () => {
    for (const name of ['industry', 'edition']) {
      const document = read(`registry/schemas/${name}.schema.json`) as Record<string, unknown>;
      expect(document.$schema).toBe('https://json-schema.org/draft/2020-12/schema');
      expect(() => schemaOf(name)).not.toThrow();
    }
  });
});
