import { describe, expect, it } from 'vitest';
import { composeEdition, editionProblems } from '@onestrand/manifest';
import { proposeSchemaStep, schemaLedgerProblems } from '@onestrand/web-data';
import ledger from '../schema-ledger.json';
import { edition, envelopeFormat, industriesWeb } from '../edition';

describe('the edition «Onestrand CRM»', () => {
  it('composes the business and the customers without a finding, and no industry', () => {
    expect(editionProblems(edition)).toEqual([]);
    const composed = composeEdition(edition);
    expect(edition.industries).toEqual([]);
    expect(industriesWeb.map(({ id, owner }) => `${owner}:${id}`)).toEqual(['module:customers']);
    expect(Object.keys(composed.contract)).toContain('customers.create');
  });

  it('has its title and the frozen names of its id', () => {
    expect(edition.title).toBe('Onestrand CRM');
    expect({
      id: edition.id,
      database: edition.database,
      storagePrefix: edition.storagePrefix,
      backupFormat: edition.backupFormat,
      envelopeFormat,
    }).toEqual({
      id: 'crm',
      database: 'crm',
      storagePrefix: 'crm:',
      backupFormat: 'crm-backup',
      envelopeFormat: 'crm-encrypted',
    });
  });

  it('keeps the schema ledger in step with its tables: nothing to add, nothing changed', () => {
    const { tables } = composeEdition(edition);
    expect(schemaLedgerProblems({ ledger, tables })).toEqual([]);
    expect(proposeSchemaStep({ ledger, tables })).toBeUndefined();
  });
});
