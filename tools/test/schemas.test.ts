import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { DomainEventSchema } from '@onestrand/contract';
import {
  EVENT_TYPE_PATTERN,
  NAME_FORM,
  NAME_KINDS,
  NAME_OWNER,
  NAMES_SCHEMA_REFERENCE,
  readNames,
} from '../src/names.ts';
import {
  OWNERS_SCHEMA_REFERENCE,
  ORDER_FAMILY,
  ORDER_ID,
  OWNER,
  parseRegister,
} from '../src/ownership.ts';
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
    [
      'a $schema that is a number',
      (copy: typeof names) => ((copy as Record<string, unknown>).$schema = 42),
    ],
    [
      'a $schema that is a URL',
      (copy: typeof names) =>
        ((copy as Record<string, unknown>).$schema = 'https://example.org/names.schema.json'),
    ],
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
    [
      'a $schema that is a number',
      (copy: typeof owners) => ((copy as Record<string, unknown>).$schema = 42),
    ],
    [
      'a $schema that is a URL',
      (copy: typeof owners) =>
        ((copy as Record<string, unknown>).$schema = 'https://example.org/owners.schema.json'),
    ],
    [
      'an order rule with an order that is no family',
      (copy: typeof owners) =>
        ((copy as Record<string, unknown>).orderRules = [
          { order: 'W0-04', role: 'platform', write: ['a/**'] },
        ]),
    ],
    [
      'an order rule without a write pattern',
      (copy: typeof owners) =>
        ((copy as Record<string, unknown>).orderRules = [
          { order: 'W*', role: 'platform', write: [] },
        ]),
    ],
    [
      'an order without a write pattern list that is empty',
      (copy: typeof owners) => (order(copy, 'W0-04').write = []),
    ],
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

describe('the guards in the code refuse a $schema that is not the relative one', () => {
  it('names and owners alike', () => {
    expect(NAMES_SCHEMA_REFERENCE).toBe('schemas/names.schema.json');
    expect(OWNERS_SCHEMA_REFERENCE).toBe('schemas/owners.schema.json');
    const names = read('registry/names.json') as Record<string, unknown>;
    const owners = read('registry/owners.json') as Record<string, unknown>;
    expect(readNames(JSON.stringify(names)).problems).toEqual([]);
    expect(parseRegister(owners).problems).toEqual([]);
    for (const bad of [
      42,
      'https://example.org/names.schema.json',
      '../schemas/names.schema.json',
    ]) {
      expect(
        readNames(JSON.stringify({ ...names, $schema: bad }))
          .problems.map((p) => p.message)
          .join(),
      ).toContain('$schema');
      expect(parseRegister({ ...owners, $schema: bad }).problems.join()).toContain('$schema');
    }
  });
});

describe('the patterns of the schemas are the patterns of the code', () => {
  /** A regular expression as a schema writes it: `source` escapes a slash, JSON does not need to. */
  const written = (regex: RegExp | string): string =>
    (typeof regex === 'string' ? regex : regex.source).replaceAll('\\/', '/');

  /** Every `pattern` in a schema document, with where it stands. */
  function patternsOf(node: unknown, where = '#'): Map<string, string> {
    const found = new Map<string, string>();
    if (Array.isArray(node)) {
      node.forEach((item, index) => {
        patternsOf(item, `${where}/${index}`).forEach((value, key) => found.set(key, value));
      });
    } else if (typeof node === 'object' && node !== null) {
      for (const [key, value] of Object.entries(node)) {
        if (key === 'pattern' && typeof value === 'string') {
          found.set(`${where}/pattern`, value);
        } else {
          patternsOf(value, `${where}/${key}`).forEach((v, k) => found.set(k, v));
        }
      }
    }
    return found;
  }

  /** The pattern a schema keeps at a place, or a failure: a pattern that is gone must not pass. */
  function patternAt(patterns: Map<string, string>, where: string): string {
    const found = patterns.get(where);
    if (found === undefined) {
      throw new Error(`no pattern at ${where}`);
    }
    return found;
  }

  /** The zod pattern of the event type in the contract: the third place the form stands. */
  function contractEventPattern(): string {
    const patterns = (DomainEventSchema.shape.type._zod.def.checks ?? []).flatMap((check) => {
      const pattern = (check._zod.def as { pattern?: unknown }).pattern;
      return pattern instanceof RegExp ? [pattern] : [];
    });
    expect(patterns).toHaveLength(1);
    return written(patterns[0] ?? '');
  }

  it('in the schema of names: every kind, the owner and the event type of the contract', () => {
    const patterns = patternsOf(read('registry/schemas/names.schema.json'));
    const mirrored = new Set<string>();
    for (const kind of NAME_KINDS) {
      const where = `#/$defs/${kind}/properties/name/pattern`;
      expect(patternAt(patterns, where), kind).toBe(written(NAME_FORM[kind]));
      mirrored.add(where);
    }
    const owner = '#/$defs/owner/pattern';
    expect(patternAt(patterns, owner)).toBe(written(NAME_OWNER));
    mirrored.add(owner);
    expect(patternAt(patterns, '#/$defs/event/properties/name/pattern')).toBe(
      written(EVENT_TYPE_PATTERN),
    );
    expect(contractEventPattern()).toBe(written(EVENT_TYPE_PATTERN));
    // A pattern added to the schema without a mirror in the code turns this red.
    expect([...patterns.keys()].sort()).toEqual([...mirrored].sort());
  });

  it('in the schema of owners: the owner, the order id and the family of orders', () => {
    const patterns = patternsOf(read('registry/schemas/owners.schema.json'));
    const expected: Record<string, RegExp> = {
      '#/properties/owners/items/properties/owner/pattern': OWNER,
      '#/properties/orders/propertyNames/pattern': ORDER_ID,
      '#/properties/orderRules/items/properties/order/pattern': ORDER_FAMILY,
    };
    for (const [where, regex] of Object.entries(expected)) {
      expect(patternAt(patterns, where), where).toBe(written(regex));
    }
    expect([...patterns.keys()].sort()).toEqual(Object.keys(expected).sort());
  });
});
