import { contractAccessProblems, createRightRegistry } from '@onestrand/access';
import {
  DomainEventSchema,
  contractJsonSchemas,
  fragmentProblems,
  isCommandErrorCode,
  operationSchemaProblems,
} from '@onestrand/contract';
import { createFeatureRegistry, featureEntryProblems } from '@onestrand/features';
import { createTableRegistry } from '@onestrand/storage';
import { describe, expect, it } from 'vitest';
import {
  CUSTOMERS_ERROR_CODES,
  CUSTOMERS_EVENT_TYPES,
  CUSTOMERS_FEATURE,
  ContactDraftSchema,
  CustomerDraftSchema,
  IMPORT_MAX_ROWS,
  NextStepSchema,
  customersContract,
  customersFeatureEntries,
  customersTables,
} from '../src';

const FEATURES = createFeatureRegistry(customersFeatureEntries);
const RIGHTS = createRightRegistry(FEATURES, { rights: [] });
const operations = Object.values(customersContract);

const company = {
  kind: 'company',
  name: 'Beispiel Treuhand GmbH',
  documentLanguage: 'de',
} as const;

describe('the contract of the customers', () => {
  it('is a fragment that is well formed', () => {
    expect(fragmentProblems(customersContract)).toEqual([]);
  });

  it.each(operations.map((operation) => [operation.name, operation] as const))(
    'has schemas JSON can carry, with the base fields required: %s',
    (_name, operation) => {
      expect(operationSchemaProblems(operation)).toEqual([]);
    },
  );

  it('can be published as JSON Schema', () => {
    expect(contractJsonSchemas(customersContract).map(({ name }) => name)).toEqual(
      operations.map(({ name }) => name),
    );
  });

  it('names only a function the register knows', () => {
    expect(featureEntryProblems(customersFeatureEntries)).toEqual([]);
    expect(
      contractAccessProblems(customersContract, { features: FEATURES, rights: RIGHTS }),
    ).toEqual([]);
    expect(new Set(operations.map(({ access }) => access.feature))).toEqual(
      new Set([CUSTOMERS_FEATURE]),
    );
  });

  it('lets staff read and write day to day, and keeps archiving and import for whoever manages', () => {
    const levels = Object.fromEntries(operations.map(({ name, access }) => [name, access.level]));
    expect(levels).toEqual({
      'customers.create': 'operate',
      'customers.update': 'operate',
      'customers.archive': 'manage',
      'customers.reactivate': 'manage',
      'customers.setNextStep': 'operate',
      'customers.contacts.add': 'operate',
      'customers.contacts.update': 'operate',
      'customers.contacts.remove': 'operate',
      'customers.notes.add': 'operate',
      'customers.import': 'manage',
      'customers.list': 'view',
      'customers.get': 'view',
      'customers.dueSteps': 'view',
    });
  });

  it('has event types in the past tense and error codes in its namespace', () => {
    for (const type of CUSTOMERS_EVENT_TYPES) {
      expect(DomainEventSchema.shape.type.safeParse(type).success, `event type ${type}`).toBe(true);
    }
    for (const code of CUSTOMERS_ERROR_CODES) {
      expect(isCommandErrorCode(code), code).toBe(true);
      expect(code.startsWith('customers.')).toBe(true);
    }
  });

  it('registers three tables; notes are only appended', () => {
    const registry = createTableRegistry(customersTables);
    expect(registry.names).toEqual(['customers', 'customer_contacts', 'customer_notes']);
    const [customers, contacts, notes] = customersTables;
    expect([customers.sync, contacts.sync, notes.sync]).toEqual([
      'single_writer',
      'single_writer',
      'ledger',
    ]);
    expect(notes.appendOnly).toBe(true);
    for (const table of customersTables) expect(table.sensitivity).toBe('internal');
  });
});

describe('the schemas of a customer', () => {
  it('takes a company, a private person with a given name, and refuses a company with one', () => {
    expect(CustomerDraftSchema.safeParse(company).success).toBe(true);
    expect(
      CustomerDraftSchema.safeParse({
        kind: 'private',
        name: 'Muster',
        givenName: 'Anna',
        documentLanguage: 'fr',
      }).success,
    ).toBe(true);
    const refused = CustomerDraftSchema.safeParse({ ...company, givenName: 'Anna' });
    expect(refused.success).toBe(false);
    expect(refused.error?.issues[0]?.path).toEqual(['givenName']);
  });

  it('refuses an empty name, an unknown kind, a wrong e-mail and a language without texts', () => {
    expect(CustomerDraftSchema.safeParse({ ...company, name: '   ' }).success).toBe(false);
    expect(CustomerDraftSchema.safeParse({ ...company, kind: 'lead' }).success).toBe(false);
    expect(CustomerDraftSchema.safeParse({ ...company, email: 'kein-mail' }).success).toBe(false);
    expect(CustomerDraftSchema.safeParse({ ...company, documentLanguage: 'es' }).success).toBe(
      false,
    );
  });

  it('keeps the due day of a next step as a calendar day, never a moment', () => {
    expect(
      NextStepSchema.safeParse({ title: 'Offerte nachfassen', due: '2026-12-03' }).success,
    ).toBe(true);
    expect(
      NextStepSchema.safeParse({ title: 'Offerte nachfassen', due: '2026-12-03T09:00:00Z' })
        .success,
    ).toBe(false);
    expect(
      NextStepSchema.safeParse({ title: 'Offerte nachfassen', due: '3.12.2026' }).success,
    ).toBe(false);
  });

  it('needs a family name for a contact', () => {
    expect(ContactDraftSchema.safeParse({ familyName: 'Muster', primary: true }).success).toBe(
      true,
    );
    expect(ContactDraftSchema.safeParse({ givenName: 'Anna', primary: false }).success).toBe(false);
  });

  it('takes an import of one row up to the limit, and not an empty one', () => {
    const input = customersContract['customers.import'].input;
    const base = {
      commandId: '01936b2e-1a2b-7c3d-8e4f-0123456789ab',
      businessId: '01936b2e-1a2b-7c3d-9e4f-0123456789ac',
    };
    const row = { customer: company, contacts: [], notes: ['Stand: Offerte'] };
    expect(input.safeParse({ ...base, rows: [row] }).success).toBe(true);
    expect(input.safeParse({ ...base, rows: [] }).success).toBe(false);
    expect(
      input.safeParse({ ...base, rows: Array.from({ length: IMPORT_MAX_ROWS + 1 }, () => row) })
        .success,
    ).toBe(false);
  });
});
