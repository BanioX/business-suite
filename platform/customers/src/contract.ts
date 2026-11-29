import { command, commandBase, query, queryBase, type ContractFragment } from '@onestrand/contract';
import { IdSchema, IsoDateTimeSchema, LocalDateSchema, nameSchema } from '@onestrand/core';
import { z } from 'zod';
import { CUSTOMERS_FEATURE } from './entries';
import {
  CUSTOMER_KINDS,
  ContactDraftSchema,
  ContactSchema,
  CustomerDraftSchema,
  CustomerSchema,
  NOTE_KINDS,
  NextStepSchema,
  NoteSchema,
} from './model';

/**
 * The contract of the customers (P-22), stage «alpha» of order W1-00: names, schemas, access and
 * events, so the use cases (W1-02), the edition «Onestrand CRM» (A-01) and the industries can
 * build against it at the same time. Summaries are English and for a technical reader; the words
 * of the app live in the catalogues.
 *
 * Levels: reading needs `view`; writing customers, contacts, notes and the next step needs
 * `operate` (staff in the field add a note after a visit); archiving, bringing back and reading a
 * whole table in at once need `manage`.
 */

/** The events this package appends: `<thing>.<what_happened>`, ids and small facts in the payload. */
export const CUSTOMERS_EVENT_TYPES = [
  'customer.created',
  'customer.updated',
  'customer.archived',
  'customer.reactivated',
  'customer.next_step_set',
  'customer_contact.added',
  'customer_contact.updated',
  'customer_contact.removed',
  'customer_note.added',
] as const;
export type CustomersEventType = (typeof CUSTOMERS_EVENT_TYPES)[number];

/**
 * The codes of errors this package throws, beyond those of the platform:
 *
 * - `customers.archived`: the customer is archived; bring it back before changing it.
 * - `customers.second_primary`: the customer already has a primary contact.
 */
export const CUSTOMERS_ERROR_CODES = ['customers.archived', 'customers.second_primary'] as const;
export type CustomersErrorCode = (typeof CUSTOMERS_ERROR_CODES)[number];

/** The most rows one import takes; a bigger table is read in several parts. */
export const IMPORT_MAX_ROWS = 2000;

/**
 * One row of a table read in (A-01, «Vorlage der Tabelle»): the customer, its contacts and the
 * texts that become notes. Parsing the file is the job of the use cases (W1-02); the contract only
 * takes rows that are already checked, so an import is one command and one transaction.
 */
export const ImportRowSchema = z.object({
  customer: CustomerDraftSchema,
  contacts: z.array(ContactDraftSchema).max(20),
  notes: z.array(nameSchema(4000)).max(20),
  nextStep: NextStepSchema.optional(),
});
export type ImportRow = z.infer<typeof ImportRowSchema>;

const CustomerIdInput = { customerId: IdSchema };

/** A customer with its due next step, for the card in «Heute». */
export const DueStepSchema = z.object({
  customerId: IdSchema,
  name: nameSchema(200),
  givenName: nameSchema(120).optional(),
  nextStep: NextStepSchema,
});
export type DueStep = z.infer<typeof DueStepSchema>;

export const customersContract = {
  'customers.create': command({
    name: 'customers.create',
    summary:
      'Creates a customer with its contacts in one transaction. At most one contact may be primary.',
    access: { feature: CUSTOMERS_FEATURE, level: 'operate' },
    input: z.object({
      ...commandBase,
      customer: CustomerDraftSchema,
      contacts: z.array(ContactDraftSchema).max(20),
    }),
    output: z.object({ customer: CustomerSchema, contacts: z.array(ContactSchema) }),
  }),
  'customers.update': command({
    name: 'customers.update',
    summary:
      'Replaces the fields a person enters on a customer; the next step and the archive mark stay. Refused for an archived customer.',
    access: { feature: CUSTOMERS_FEATURE, level: 'operate' },
    input: z.object({ ...commandBase, ...CustomerIdInput, customer: CustomerDraftSchema }),
    output: z.object({ customer: CustomerSchema }),
  }),
  'customers.archive': command({
    name: 'customers.archive',
    summary:
      'Marks a customer as archived: it leaves the lists, its row, contacts, notes and history stay.',
    access: { feature: CUSTOMERS_FEATURE, level: 'manage' },
    input: z.object({ ...commandBase, ...CustomerIdInput }),
    output: z.object({ customer: CustomerSchema }),
  }),
  'customers.reactivate': command({
    name: 'customers.reactivate',
    summary: 'Brings an archived customer back into the lists.',
    access: { feature: CUSTOMERS_FEATURE, level: 'manage' },
    input: z.object({ ...commandBase, ...CustomerIdInput }),
    output: z.object({ customer: CustomerSchema }),
  }),
  'customers.setNextStep': command({
    name: 'customers.setNextStep',
    summary:
      'Sets or clears the one next step of a customer, with the calendar day it is due. A cleared step stays in the history through its event.',
    access: { feature: CUSTOMERS_FEATURE, level: 'operate' },
    input: z.object({ ...commandBase, ...CustomerIdInput, nextStep: NextStepSchema.nullable() }),
    output: z.object({ customer: CustomerSchema }),
  }),
  'customers.contacts.add': command({
    name: 'customers.contacts.add',
    summary: 'Adds a contact person to a customer.',
    access: { feature: CUSTOMERS_FEATURE, level: 'operate' },
    input: z.object({ ...commandBase, ...CustomerIdInput, contact: ContactDraftSchema }),
    output: z.object({ contact: ContactSchema }),
  }),
  'customers.contacts.update': command({
    name: 'customers.contacts.update',
    summary: 'Replaces the fields of a contact person.',
    access: { feature: CUSTOMERS_FEATURE, level: 'operate' },
    input: z.object({ ...commandBase, contactId: IdSchema, contact: ContactDraftSchema }),
    output: z.object({ contact: ContactSchema }),
  }),
  'customers.contacts.remove': command({
    name: 'customers.contacts.remove',
    summary:
      'Removes a contact person (soft delete: the row keeps its id for the history and is no longer listed).',
    access: { feature: CUSTOMERS_FEATURE, level: 'operate' },
    input: z.object({ ...commandBase, contactId: IdSchema }),
    output: z.object({}),
  }),
  'customers.notes.add': command({
    name: 'customers.notes.add',
    summary:
      'Appends a note to a customer: what was said or done and when. Notes are never changed; a correction is a new note.',
    access: { feature: CUSTOMERS_FEATURE, level: 'operate' },
    input: z.object({
      ...commandBase,
      ...CustomerIdInput,
      kind: z.enum(NOTE_KINDS),
      at: IsoDateTimeSchema,
      text: nameSchema(4000),
    }),
    output: z.object({ note: NoteSchema }),
  }),
  'customers.import': command({
    name: 'customers.import',
    summary:
      'Creates customers from rows of a table the person read in and checked, all in one transaction: every row or none.',
    access: { feature: CUSTOMERS_FEATURE, level: 'manage' },
    input: z.object({
      ...commandBase,
      rows: z.array(ImportRowSchema).min(1).max(IMPORT_MAX_ROWS),
    }),
    output: z.object({ customerIds: z.array(IdSchema) }),
  }),
  'customers.list': query({
    name: 'customers.list',
    summary:
      'Lists the customers of the business, sorted by name. The search matches name, given name, reference, sector, city and contact names, without regard to case and accents.',
    access: { feature: CUSTOMERS_FEATURE, level: 'view' },
    input: z.object({
      ...queryBase,
      search: z.string().trim().max(120).optional(),
      kinds: z.array(z.enum(CUSTOMER_KINDS)).max(CUSTOMER_KINDS.length).optional(),
      includeArchived: z.boolean().optional(),
    }),
    output: z.object({ customers: z.array(CustomerSchema) }),
  }),
  'customers.get': query({
    name: 'customers.get',
    summary: 'Reads one customer with its listed contacts and its notes, newest note first.',
    access: { feature: CUSTOMERS_FEATURE, level: 'view' },
    input: z.object({ ...queryBase, ...CustomerIdInput }),
    output: z.object({
      customer: CustomerSchema,
      contacts: z.array(ContactSchema),
      notes: z.array(NoteSchema),
    }),
  }),
  'customers.dueSteps': query({
    name: 'customers.dueSteps',
    summary:
      'Lists the next steps due on or before a calendar day, earliest first, for customers that are not archived.',
    access: { feature: CUSTOMERS_FEATURE, level: 'view' },
    input: z.object({ ...queryBase, until: LocalDateSchema }),
    output: z.object({ steps: z.array(DueStepSchema) }),
  }),
} as const satisfies ContractFragment;
