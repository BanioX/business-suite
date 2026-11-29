import { guardUseCases, OWNER_PROFILE, type AccessContext } from '@onestrand/access';
import { createClient, createInvoker, inProcessTransport } from '@onestrand/client';
import {
  command,
  commandBase,
  createCommandKit,
  query,
  queryBase,
  type CommandOperation,
  type ContractFragment,
  type UseCasesOf,
} from '@onestrand/contract';
import { nameSchema, syncFields } from '@onestrand/core';
import { createTableRegistry, defineTable } from '@onestrand/storage';
import { createTestContext } from '@onestrand/testing';
import { z } from 'zod';
import type { ExposurePolicy } from '../src';

/**
 * A made-up edition for the tests of the assistant: functions with a normal, an internal and a
 * sensitive table, a delicate right, and a command that needs explicit confirmation.
 */

export const CustomerSchema = z.object({
  ...syncFields,
  name: nameSchema(120),
  /** Internal: the people of the business, not third parties. */
  phone: nameSchema(40).optional(),
  /** Sensitive: never for a model. */
  health: nameSchema(200).optional(),
});

export const customersTable = defineTable({
  name: 'customers',
  schema: CustomerSchema,
  indexes: ['updatedAt'],
  sensitivity: 'normal',
  fields: { phone: 'internal', health: 'sensitive' },
  sync: 'single_writer',
});

const RowSchema = z.object({ ...syncFields, text: nameSchema(200) });
export const notesTable = defineTable({
  name: 'notes',
  schema: RowSchema,
  indexes: ['updatedAt'],
  sensitivity: 'internal',
  sync: 'single_writer',
});
export const journalTable = defineTable({
  name: 'journal',
  schema: RowSchema,
  indexes: ['updatedAt'],
  sensitivity: 'sensitive',
  sync: 'single_writer',
});

const none = z.object({});

export const contract = {
  'customers.create': command({
    name: 'customers.create',
    summary: 'Creates a customer.',
    access: { feature: 'customers', level: 'operate' },
    input: z.object({
      ...commandBase,
      name: nameSchema(120),
      phone: nameSchema(40).optional(),
      health: nameSchema(200).optional(),
    }),
    output: z.object({ customer: CustomerSchema }),
  }),
  'customers.list': query({
    name: 'customers.list',
    summary: 'Lists the customers.',
    access: { feature: 'customers', level: 'view' },
    input: z.object({ ...queryBase }),
    output: z.object({ customers: z.array(CustomerSchema) }),
  }),
  'customers.intake': command({
    name: 'customers.intake',
    summary: 'Records the health note at intake.',
    access: { feature: 'customers', level: 'operate' },
    input: z.object({ ...commandBase, name: nameSchema(120), health: nameSchema(200) }),
    output: none,
  }),
  'notes.add': command({
    name: 'notes.add',
    summary: 'Adds an internal note.',
    access: { feature: 'notes', level: 'operate' },
    input: z.object({ ...commandBase, text: nameSchema(200) }),
    output: none,
  }),
  'journal.entries.add': command({
    name: 'journal.entries.add',
    summary: 'Adds a journal entry.',
    access: { feature: 'journal', level: 'operate' },
    input: z.object({ ...commandBase, text: nameSchema(200) }),
    output: none,
  }),
  'team.wages.set': command({
    name: 'team.wages.set',
    summary: 'Sets a wage in cents.',
    access: { feature: 'team', level: 'manage', rights: ['wages'] },
    input: z.object({ ...commandBase, cents: z.int().min(0) }),
    output: none,
  }),
  'invoices.draft.create': command({
    name: 'invoices.draft.create',
    summary: 'Creates an invoice draft.',
    access: { feature: 'invoices', level: 'operate' },
    input: z.object({ ...commandBase, title: nameSchema(120) }),
    output: none,
  }),
  'invoices.issue': command({
    name: 'invoices.issue',
    summary: 'Issues an invoice to the customer; it is locked afterwards.',
    access: { feature: 'invoices', level: 'operate' },
    input: z.object({ ...commandBase, title: nameSchema(120) }),
    output: none,
  }),
} as const satisfies ContractFragment;

export const FEATURES = ['customers', 'notes', 'journal', 'team', 'invoices'] as const;
export const EXPLICIT = ['invoices.issue'] as const;

export const exposure: ExposurePolicy = {
  tables: [
    { table: customersTable, feature: 'customers' },
    { table: notesTable, feature: 'notes' },
    { table: journalTable, feature: 'journal' },
  ],
};

export const owner: AccessContext = { profile: OWNER_PROFILE, features: FEATURES };

export function custom(
  levels: Record<string, 'view' | 'operate' | 'manage'>,
  rights: string[] = [],
): AccessContext {
  return { profile: { type: 'custom', levels, rights }, features: FEATURES };
}

export async function setup(person: AccessContext = owner) {
  const t = await createTestContext({ registry: createTableRegistry([customersTable]) });
  const kit = createCommandKit(t.ctx);
  const customers = t.storage.table(customersTable);
  // A command that only records that it ran.
  const recording = (operation: CommandOperation, type: string) => async (raw: unknown) => {
    const input = operation.input.parse(raw) as { businessId: string };
    return kit.runCommand(operation, input as never, async () => {
      await kit.emit(input.businessId as never, type, {});
      return {};
    });
  };
  const useCases: UseCasesOf<typeof contract> = {
    'customers.create': async (raw) => {
      const operation = contract['customers.create'];
      const input = operation.input.parse(raw);
      return kit.runCommand(operation, input, async () => {
        const customer = {
          id: t.ctx.ids.next(),
          businessId: input.businessId,
          name: input.name,
          ...(input.phone === undefined ? {} : { phone: input.phone }),
          ...(input.health === undefined ? {} : { health: input.health }),
          ...kit.stamps(),
        };
        await customers.add(customer);
        await kit.emit(input.businessId, 'customer.created', { customerId: customer.id });
        return { customer };
      });
    },
    'customers.list': async (raw) => {
      const input = contract['customers.list'].input.parse(raw);
      return { customers: await customers.ofBusiness(input.businessId) };
    },
    'customers.intake': recording(
      contract['customers.intake'],
      'customer.intake_recorded',
    ) as never,
    'notes.add': recording(contract['notes.add'], 'note.added') as never,
    'journal.entries.add': recording(
      contract['journal.entries.add'],
      'journal_entry.added',
    ) as never,
    'team.wages.set': recording(contract['team.wages.set'], 'wage.set') as never,
    'invoices.draft.create': recording(
      contract['invoices.draft.create'],
      'invoice_draft.created',
    ) as never,
    'invoices.issue': recording(contract['invoices.issue'], 'invoice.issued') as never,
  };
  // The use cases are wrapped by the guard of the platform, as an edition does: the person's rights.
  const guarded = guardUseCases(contract, useCases, () => person);
  const transport = inProcessTransport(guarded);
  const options = { businessId: t.businessId, ids: t.ids };
  return {
    t,
    person,
    invoke: createInvoker(contract, transport, options),
    client: createClient(contract, transport, options),
  };
}

export async function eventTypes(t: {
  snapshot: () => Promise<{ events: readonly { type: string }[] }>;
}) {
  return (await t.snapshot()).events.map((event) => event.type);
}
