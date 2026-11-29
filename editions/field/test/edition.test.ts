import { describe, expect, it } from 'vitest';
import { composeEdition, editionProblems } from '@onestrand/manifest';
import { proposeSchemaStep, schemaLedgerProblems } from '@onestrand/web-data';
import ledger from '../schema-ledger.json';
import { edition, envelopeFormat, industriesWeb } from '../edition';

describe('the edition «Vor Ort»', () => {
  it('composes the platform and the reference industry without a finding', () => {
    expect(editionProblems(edition)).toEqual([]);
    const composed = composeEdition(edition);
    expect(edition.industries.map(({ id }) => id)).toEqual(['muster']);
    expect(industriesWeb.map(({ id }) => id)).toEqual(['muster']);
    expect(Object.keys(composed.contract)).toContain('muster.entries.add');
  });

  it('has the working title and the frozen names of its id', () => {
    expect(edition.title).toBe('Vor Ort');
    expect({
      id: edition.id,
      database: edition.database,
      storagePrefix: edition.storagePrefix,
      backupFormat: edition.backupFormat,
      envelopeFormat,
    }).toEqual({
      id: 'field',
      database: 'field',
      storagePrefix: 'field:',
      backupFormat: 'field-backup',
      envelopeFormat: 'field-encrypted',
    });
  });

  it('keeps the schema ledger in step with its tables: nothing to add, nothing changed', () => {
    const { tables } = composeEdition(edition);
    expect(schemaLedgerProblems({ ledger, tables })).toEqual([]);
    expect(proposeSchemaStep({ ledger, tables })).toBeUndefined();
  });
});
