import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  BUSINESS_EVENT_TYPES,
  businessContract,
  businessFeatureEntries,
  businessRightEntries,
  businessTables,
} from '@onestrand/business';
import {
  CUSTOMERS_EVENT_TYPES,
  customersContract,
  customersFeatureEntries,
  customersTables,
} from '@onestrand/customers';
import { PLATFORM_UNITS } from '@onestrand/core';
import { RESERVED_TABLE_NAMES } from '@onestrand/storage';
import { describe, expect, it } from 'vitest';
import { loadEditions } from '../src/editions.ts';
import { loadIndustries } from '../src/industries.ts';
import {
  NAMES_PATH,
  editionNames,
  industryNames,
  namesProblems,
  packageNames,
  readNames,
  type UsedName,
} from '../src/names.ts';
import { formatProblem, readTextFiles, REPO_ROOT } from '../src/repo-files.ts';

/** Every industry of the repository, read from its manifest: a new one is read without a line here. */
const industries = await loadIndustries(REPO_ROOT);

/** Every edition of the repository, read from `editions/<id>/edition.ts`. */
const editions = await loadEditions(REPO_ROOT);

/**
 * Every identifier stands in the name register, none twice (docs/architektur.md, 3.4; acceptance
 * of W0-01). The format and the rules are written down in `tools/src/names.ts`. A new identifier
 * is entered by the head in `registry/names.json` before the code uses it.
 */
describe('identifiers of the suite (registry/names.json)', () => {
  const file = join(REPO_ROOT, NAMES_PATH);
  const { entries, problems } = readNames(
    existsSync(file) ? readFileSync(file, 'utf8') : undefined,
  );
  const used: UsedName[] = [
    ...packageNames(readTextFiles(REPO_ROOT)),
    ...RESERVED_TABLE_NAMES.map((name) => ({
      kind: 'table' as const,
      name,
      path: 'platform/storage/src/tables.ts',
    })),
    ...PLATFORM_UNITS.ids.map((name) => ({
      kind: 'unit' as const,
      name,
      path: 'platform/core/src/units.ts',
    })),
    // What the package for the business sets for good, read from its exports, not from a list.
    ...businessTables.map(({ name }) => ({
      kind: 'table' as const,
      name,
      path: 'platform/business/src/model.ts',
    })),
    ...Object.keys(businessContract).map((name) => ({
      kind: 'operation' as const,
      name,
      path: 'platform/business/src/contract.ts',
    })),
    ...BUSINESS_EVENT_TYPES.map((name) => ({
      kind: 'event' as const,
      name,
      path: 'platform/business/src/contract.ts',
    })),
    ...businessFeatureEntries.features.map(({ id }) => ({
      kind: 'feature' as const,
      name: id,
      path: 'platform/business/src/entries.ts',
    })),
    ...businessFeatureEntries.groups.map(({ id }) => ({
      kind: 'module' as const,
      name: id,
      path: 'platform/business/src/entries.ts',
    })),
    ...businessRightEntries.rights.map(({ id }) => ({
      kind: 'right' as const,
      name: id,
      path: 'platform/business/src/entries.ts',
    })),
    // The customers (P-22), read from the exports of the package in the same way.
    ...customersTables.map(({ name }) => ({
      kind: 'table' as const,
      name,
      path: 'platform/customers/src/model.ts',
    })),
    ...Object.keys(customersContract).map((name) => ({
      kind: 'operation' as const,
      name,
      path: 'platform/customers/src/contract.ts',
    })),
    ...CUSTOMERS_EVENT_TYPES.map((name) => ({
      kind: 'event' as const,
      name,
      path: 'platform/customers/src/contract.ts',
    })),
    ...customersFeatureEntries.features.map(({ id }) => ({
      kind: 'feature' as const,
      name: id,
      path: 'platform/customers/src/entries.ts',
    })),
    ...customersFeatureEntries.groups.map(({ id }) => ({
      kind: 'module' as const,
      name: id,
      path: 'platform/customers/src/entries.ts',
    })),
    ...industries.flatMap(({ folder, manifest }) => industryNames(manifest, folder.entry)),
    // The frozen names of every edition: its id, database, key prefix, backup format and envelope.
    ...editions.flatMap(({ entry, edition, envelopeFormat }) =>
      editionNames(edition, envelopeFormat, entry),
    ),
  ];

  it('reads the identifiers the code uses', () => {
    // A guard that reads nothing would pass for the wrong reason.
    const names = used.map((entry) => `${entry.kind} ${entry.name}`);
    expect(names).toContain('package @onestrand/core');
    expect(names).toContain('table businesses');
    expect(names).toContain('unit m2');
    expect(names).toContain('table people');
    expect(names).toContain('operation business.create');
    expect(names).toContain('event business.created');
    expect(names).toContain('feature business');
    expect(names).toContain('module business');
    expect(names).toContain('right settings');
    // The industries: their package and what their manifests set, the reference industry first.
    expect(industries.map(({ folder }) => folder.id)).toContain('muster');
    expect(names).toContain('package @onestrand-industry/muster');
    expect(names).toContain('table muster_entries');
    expect(names).toContain('operation muster.entries.add');
    expect(names).toContain('event muster_entry.added');
    expect(names).toContain('feature muster.entries');
    expect(names).toContain('module muster.journal');
    expect(names).toContain('right muster.journal_read');
    // The editions: their package and their frozen names.
    expect(editions.map(({ id }) => id)).toContain('field');
    expect(names).toContain('package @onestrand-edition/field');
    expect(names).toContain('edition field');
    expect(names).toContain('database field');
    expect(names).toContain('storage_prefix field:');
    expect(names).toContain('backup_format field-backup');
    expect(names).toContain('envelope_format field-encrypted');
    for (const { folder, manifest } of industries) {
      expect(industryNames(manifest, folder.entry).length, folder.id).toBeGreaterThan(0);
    }
  });

  it('has a register that is well formed', () => {
    expect(problems.map(formatProblem)).toEqual([]);
  });

  it('holds every identifier the code uses, and no active one the code has dropped', () => {
    if (entries === undefined) {
      throw new Error(`${NAMES_PATH} cannot be read, so no identifier can be judged.`);
    }
    expect(namesProblems(entries, used).map(formatProblem)).toEqual([]);
  });
});
