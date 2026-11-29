import { fieldSensitivity, type TableDefinition } from '@onestrand/storage';
import { allFieldNames } from './schema';
import { z } from 'zod';

/**
 * What a model may be shown (suite ADR-0005, ADR-0006): the sensitivity of the tables and fields
 * of the storage decides. `sensitive` is never shown. `internal` is shown only where the edition
 * says so by name. `normal` is shown.
 *
 * An operation does not say which tables it touches (debt TD-170), so the link is the function: a
 * table belongs to a function, and an operation of that function may read or write that table.
 * The rule is therefore the careful one: one table of a function that may not be shown withholds
 * every operation of that function. A hidden field is hidden in every operation of every
 * function, by its name.
 */

/** A table and the function it belongs to (the same pair `TableAccess` of `@onestrand/access` has). */
export interface ExposedTable {
  table: TableDefinition;
  /** The id of the function the table belongs to. */
  feature: string;
}

/** What the edition tells the assistant about its data. */
export interface ExposurePolicy {
  /** Every table that has data a model could be shown. A function without a table here is open. */
  tables: readonly ExposedTable[];
  /**
   * The internal data the model may be shown, each as a table name (`notes`) or as `table.field`
   * (`notes.text`). A table name allows the table and all its internal fields. Sensitive data
   * cannot be allowed.
   */
  allowInternal?: readonly string[];
}

/** Why an operation is not offered to a model because of its data. */
export type ExposureWithheld = 'sensitive_table' | 'internal_table';

/** What a function lets a model see. */
export interface FeatureExposure {
  withheld?: ExposureWithheld;
  /** Names of fields to take out of every schema and every result, of every function. */
  hiddenFields: ReadonlySet<string>;
}

/** The names of the fields a table schema declares at its top level. */
function fieldsOf(table: TableDefinition): readonly string[] {
  try {
    return [...allFieldNames(z.toJSONSchema(table.schema))];
  } catch {
    // A schema JSON cannot carry: the declared overrides are all that is known.
    return Object.keys(table.fields);
  }
}

/**
 * The rule above, worked out once for a function. Whether the function is withheld depends on its
 * own tables; the hidden fields come from every table of the policy, because an operation of one
 * function may return rows of a table of another (matching is by field name).
 */
export function exposureOf(feature: string, policy: ExposurePolicy | undefined): FeatureExposure {
  const allowed = new Set(policy?.allowInternal ?? []);
  const hidden = new Set<string>();
  let withheld: ExposureWithheld | undefined;
  for (const { table, feature: owner } of policy?.tables ?? []) {
    const wholeTableAllowed = allowed.has(table.name);
    const tableWithheld: ExposureWithheld | undefined =
      table.sensitivity === 'sensitive'
        ? 'sensitive_table'
        : table.sensitivity === 'internal' && !wholeTableAllowed
          ? 'internal_table'
          : undefined;
    if (tableWithheld !== undefined) {
      if (owner === feature) {
        withheld ??= tableWithheld;
      }
      continue;
    }
    for (const field of fieldsOf(table)) {
      const level = fieldSensitivity(table, field);
      if (
        level === 'sensitive' ||
        (level === 'internal' && !wholeTableAllowed && !allowed.has(`${table.name}.${field}`))
      ) {
        hidden.add(field);
      }
    }
  }
  return withheld === undefined ? { hiddenFields: hidden } : { withheld, hiddenFields: hidden };
}

/** The fields hidden in every operation, whatever its function. */
export function hiddenFieldsOf(policy: ExposurePolicy | undefined): ReadonlySet<string> {
  return exposureOf('', policy).hiddenFields;
}

/** Allowances that name no table or no field of the policy are mistakes; the problems are data. */
export function exposureProblems(policy: ExposurePolicy): readonly string[] {
  const names = new Map<string, ReadonlySet<string>>();
  for (const { table } of policy.tables) {
    names.set(table.name, new Set(fieldsOf(table)));
  }
  const problems: string[] = [];
  for (const entry of policy.allowInternal ?? []) {
    const [tableName = '', field] = entry.split('.');
    const known = names.get(tableName);
    if (known === undefined) {
      problems.push(`allowInternal ${entry}: no such table`);
    } else if (field !== undefined && !known.has(field)) {
      problems.push(`allowInternal ${entry}: no such field`);
    }
  }
  const tables = new Map(policy.tables.map(({ table }) => [table.name, table]));
  for (const entry of policy.allowInternal ?? []) {
    const [tableName = '', field] = entry.split('.');
    const table = tables.get(tableName);
    if (
      table !== undefined &&
      (field === undefined ? table.sensitivity : fieldSensitivity(table, field)) === 'sensitive'
    ) {
      problems.push(`allowInternal ${entry}: sensitive data cannot be allowed`);
    }
  }
  return problems;
}
