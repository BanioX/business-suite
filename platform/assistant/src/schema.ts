import type { JsonSchema } from '@onestrand/contract';

/**
 * Helpers over JSON Schema as plain data: take fields out of it, and turn it into TypeScript text.
 * A schema is treated as data of unknown shape; only the parts this package acts on are read.
 */

type Plain = Record<string, unknown>;

/** A deep copy of plain data (what JSON can carry). */
export function cloneJson<TValue>(value: TValue): TValue {
  return JSON.parse(JSON.stringify(value)) as TValue;
}

function isPlain(value: unknown): value is Plain {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * A copy of the schema without the named fields: they are taken out of every `properties` and
 * every `required` list, at any depth. Nothing else changes.
 */
export function withoutFields(schema: JsonSchema, names: ReadonlySet<string>): JsonSchema {
  if (names.size === 0) {
    return cloneJson(schema);
  }
  const strip = (value: unknown): unknown => {
    if (Array.isArray(value)) {
      return value.map(strip);
    }
    if (!isPlain(value)) {
      return value;
    }
    const copy: Plain = {};
    for (const [key, inner] of Object.entries(value)) {
      if (key === 'properties' && isPlain(inner)) {
        copy[key] = Object.fromEntries(
          Object.entries(inner)
            .filter(([field]) => !names.has(field))
            .map(([field, fieldSchema]) => [field, strip(fieldSchema)]),
        );
      } else if (key === 'required' && Array.isArray(inner)) {
        copy[key] = inner.filter((field) => typeof field !== 'string' || !names.has(field));
      } else {
        copy[key] = strip(inner);
      }
    }
    return copy;
  };
  return strip(schema) as JsonSchema;
}

/** True if some object in the schema requires one of the fields. */
export function requiresAnyOf(schema: JsonSchema, names: ReadonlySet<string>): boolean {
  const search = (value: unknown): boolean => {
    if (Array.isArray(value)) {
      return value.some(search);
    }
    if (!isPlain(value)) {
      return false;
    }
    return Object.entries(value).some(([key, inner]) =>
      key === 'required' && Array.isArray(inner)
        ? inner.some((field) => typeof field === 'string' && names.has(field))
        : search(inner),
    );
  };
  return search(schema);
}

/**
 * The first key of `input`, at any depth, that is in `hidden` or that `parsed` (what the schema
 * accepted of the same input) does not have: a key the schema does not know. `undefined` if none.
 */
export function strayKey(
  input: unknown,
  parsed: unknown,
  hidden: ReadonlySet<string>,
  path = '',
): string | undefined {
  if (Array.isArray(input)) {
    const kept: unknown = Array.isArray(parsed) ? parsed : [];
    for (const [index, item] of input.entries()) {
      const found = strayKey(item, (kept as unknown[])[index], hidden, `${path}[${index}]`);
      if (found !== undefined) {
        return found;
      }
    }
    return undefined;
  }
  if (!isPlain(input)) {
    return undefined;
  }
  const kept = isPlain(parsed) ? parsed : {};
  for (const [field, inner] of Object.entries(input)) {
    const here = path === '' ? field : `${path}.${field}`;
    if (hidden.has(field) || !Object.hasOwn(kept, field)) {
      return here;
    }
    const found = strayKey(inner, kept[field], hidden, here);
    if (found !== undefined) {
      return found;
    }
  }
  return undefined;
}

/** The names of the properties of an object schema, at the top level. */
export function topLevelFields(schema: JsonSchema): readonly string[] {
  const properties: unknown = isPlain(schema) ? schema.properties : undefined;
  return isPlain(properties) ? Object.keys(properties) : [];
}

/** Every property name that occurs anywhere in the schema. */
export function allFieldNames(schema: JsonSchema): ReadonlySet<string> {
  const names = new Set<string>();
  const walk = (value: unknown): void => {
    if (Array.isArray(value)) {
      value.forEach(walk);
    } else if (isPlain(value)) {
      for (const [key, inner] of Object.entries(value)) {
        if (key === 'properties' && isPlain(inner)) {
          for (const [field, fieldSchema] of Object.entries(inner)) {
            names.add(field);
            walk(fieldSchema);
          }
        } else {
          walk(inner);
        }
      }
    }
  };
  walk(schema);
  return names;
}

const IDENTIFIER = /^[A-Za-z_$][A-Za-z0-9_$]*$/;
const MAX_DEPTH = 12;

function key(name: string): string {
  return IDENTIFIER.test(name) ? name : JSON.stringify(name);
}

function comment(text: unknown, indent: string): string {
  return typeof text === 'string' && text.length > 0
    ? `${indent}/** ${text.replaceAll('*/', '* /').replaceAll('\n', ' ')} */\n`
    : '';
}

function literal(value: unknown): string {
  return value === null || ['string', 'number', 'boolean'].includes(typeof value)
    ? JSON.stringify(value)
    : 'unknown';
}

function union(parts: readonly string[], joiner: string): string {
  const unique = [...new Set(parts)];
  return unique.length === 0
    ? 'unknown'
    : unique.map((part) => (part.includes(' ') ? `(${part})` : part)).join(joiner);
}

/**
 * A TypeScript type, as text, for a JSON Schema as zod writes it: objects, arrays, strings,
 * numbers, booleans, null, enums, constants, unions and intersections. A reference is looked up in
 * `$defs` of the root; what it cannot express becomes `unknown`, never a guess.
 */
export function typeText(
  schema: JsonSchema,
  indent = '',
  root: JsonSchema = schema,
  depth = 0,
): string {
  if (!isPlain(schema) || depth > MAX_DEPTH) {
    return 'unknown';
  }
  const next = (inner: unknown, extra = ''): string =>
    typeText(inner as JsonSchema, indent + extra, root, depth + 1);
  const ref = schema.$ref;
  if (typeof ref === 'string') {
    const defs: unknown = isPlain(root) ? root.$defs : undefined;
    const target =
      ref.startsWith('#/$defs/') && isPlain(defs) ? defs[ref.slice('#/$defs/'.length)] : undefined;
    return target === undefined ? 'unknown' : next(target);
  }
  if (Array.isArray(schema.enum)) {
    return union(schema.enum.map(literal), ' | ');
  }
  if ('const' in schema) {
    return literal(schema.const);
  }
  for (const [word, joiner] of [
    ['anyOf', ' | '],
    ['oneOf', ' | '],
    ['allOf', ' & '],
  ] as const) {
    const parts = schema[word];
    if (Array.isArray(parts)) {
      return union(
        parts.map((part) => next(part)),
        joiner,
      );
    }
  }
  const type = schema.type;
  if (Array.isArray(type)) {
    return union(
      type.map((single) => next({ ...schema, type: single })),
      ' | ',
    );
  }
  switch (type) {
    case 'string':
      return 'string';
    case 'number':
    case 'integer':
      return 'number';
    case 'boolean':
      return 'boolean';
    case 'null':
      return 'null';
    case 'array': {
      const prefix = schema.prefixItems;
      if (Array.isArray(prefix)) {
        return `[${prefix.map((item) => next(item)).join(', ')}]`;
      }
      const item = next(schema.items ?? {});
      return item.includes(' ') ? `(${item})[]` : `${item}[]`;
    }
    case 'object':
      return objectText(schema, indent, next);
    case undefined:
    default:
      return isPlain(schema.properties) ? objectText(schema, indent, next) : 'unknown';
  }
}

function objectText(
  schema: Plain,
  indent: string,
  next: (inner: unknown, extra?: string) => string,
): string {
  const properties = isPlain(schema.properties) ? schema.properties : {};
  const required = new Set(
    Array.isArray(schema.required)
      ? schema.required.filter((item): item is string => typeof item === 'string')
      : [],
  );
  const lines = Object.entries(properties).map(
    ([name, inner]) =>
      `${comment(isPlain(inner) ? inner.description : undefined, `${indent}  `)}${indent}  ${key(name)}${required.has(name) ? `: ${next(inner, '  ')}` : `?: ${next(inner, '  ')} | undefined`};`,
  );
  const extra = schema.additionalProperties;
  if (isPlain(extra)) {
    lines.push(`${indent}  [key: string]: ${next(extra, '  ')};`);
  } else if (extra === true) {
    lines.push(`${indent}  [key: string]: unknown;`);
  }
  return lines.length === 0 ? '{}' : `{\n${lines.join('\n')}\n${indent}}`;
}
