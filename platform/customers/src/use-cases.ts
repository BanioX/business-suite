import { CommandError, createCommandKit, type UseCasesOf } from '@onestrand/contract';
import type { Id, LocalDate } from '@onestrand/core';
import type { UseCaseEnvironment } from '@onestrand/manifest';
import { alive, requireRow } from '@onestrand/storage';
import { customersContract, type DueStep, type ImportRow } from './contract';
import {
  contactsTable,
  customersTable,
  notesTable,
  type Contact,
  type ContactDraft,
  type Customer,
  type CustomerDraft,
  type Note,
} from './model';

/**
 * The use cases of the customers (P-22, order W1-02): one for each operation of the contract,
 * built from what the edition hands every part. The guard around them checks function, level and
 * rights; here stands what no guard can see: one primary contact, no change to an archived
 * customer, notes only appended, an import that writes every row or none.
 */

/** Lower case without accents: «Zürich» and «zurich» meet in a search. */
export function searchKey(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

/** The name a list shows first: the family name, then the given name of a private person. */
function sortName(customer: Customer): string {
  return searchKey(`${customer.name} ${customer.givenName ?? ''}`);
}

function byName(a: Customer, b: Customer): number {
  const left = sortName(a);
  const right = sortName(b);
  if (left !== right) {
    return left < right ? -1 : 1;
  }
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

function checkPrimary(contacts: readonly ContactDraft[]): void {
  if (contacts.filter((contact) => contact.primary).length > 1) {
    throw new CommandError('customers.second_primary', 'At most one contact is primary');
  }
}

function requireActive(customer: Customer): void {
  if (customer.archivedAt !== undefined) {
    throw new CommandError('customers.archived', `Customer ${customer.id} is archived`);
  }
}

export function createCustomersUseCases({
  ctx,
}: UseCaseEnvironment): UseCasesOf<typeof customersContract> {
  const { emit, runCommand, stamps } = createCommandKit(ctx);
  const customers = ctx.storage.table(customersTable);
  const contacts = ctx.storage.table(contactsTable);
  const notes = ctx.storage.table(notesTable);

  const requireCustomer = (businessId: Id, customerId: Id) =>
    requireRow(customers, businessId, customerId, 'Customer');

  async function contactsOf(businessId: Id, customerId: Id): Promise<Contact[]> {
    return alive(await contacts.ofBusiness(businessId)).filter(
      (contact) => contact.customerId === customerId,
    );
  }

  /** Writes a new customer with its contacts, notes and next step; the caller runs the command. */
  async function addCustomer(
    businessId: Id,
    draft: CustomerDraft,
    drafts: readonly ContactDraft[],
    texts: readonly string[] = [],
    nextStep?: ImportRow['nextStep'],
  ): Promise<{ customer: Customer; contacts: Contact[] }> {
    checkPrimary(drafts);
    const customer: Customer = {
      id: ctx.ids.next(),
      businessId,
      ...draft,
      ...(nextStep === undefined ? {} : { nextStep }),
      ...stamps(),
    };
    await customers.add(customer);
    await emit(businessId, 'customer.created', { customerId: customer.id, kind: customer.kind });
    const added: Contact[] = [];
    for (const contactDraft of drafts) {
      const contact: Contact = {
        id: ctx.ids.next(),
        businessId,
        customerId: customer.id,
        ...contactDraft,
        ...stamps(),
      };
      await contacts.add(contact);
      await emit(businessId, 'customer_contact.added', {
        customerId: customer.id,
        contactId: contact.id,
      });
      added.push(contact);
    }
    for (const text of texts) {
      const note: Note = {
        id: ctx.ids.next(),
        businessId,
        customerId: customer.id,
        kind: 'note',
        at: ctx.clock.now(),
        text,
        authorId: ctx.actor,
        ...stamps(),
      };
      await notes.add(note);
      await emit(businessId, 'customer_note.added', { customerId: customer.id, noteId: note.id });
    }
    return { customer, contacts: added };
  }

  /** Writes a changed customer back with a new `updatedAt`. */
  async function save(customer: Customer): Promise<Customer> {
    const saved: Customer = { ...customer, updatedAt: ctx.clock.now() };
    await customers.put(saved);
    return saved;
  }

  return {
    'customers.create': async (raw) => {
      const operation = customersContract['customers.create'];
      const input = operation.input.parse(raw);
      return runCommand(operation, input, () =>
        addCustomer(input.businessId, input.customer, input.contacts),
      );
    },
    'customers.update': async (raw) => {
      const operation = customersContract['customers.update'];
      const input = operation.input.parse(raw);
      return runCommand(operation, input, async () => {
        const current = await requireCustomer(input.businessId, input.customerId);
        requireActive(current);
        // The entered fields are replaced as a whole: a field left out of the draft is cleared.
        const customer = await save({
          id: current.id,
          businessId: current.businessId,
          createdAt: current.createdAt,
          updatedAt: current.updatedAt,
          ...input.customer,
          ...(current.nextStep === undefined ? {} : { nextStep: current.nextStep }),
        });
        await emit(input.businessId, 'customer.updated', { customerId: customer.id });
        return { customer };
      });
    },
    'customers.archive': async (raw) => {
      const operation = customersContract['customers.archive'];
      const input = operation.input.parse(raw);
      return runCommand(operation, input, async () => {
        const current = await requireCustomer(input.businessId, input.customerId);
        requireActive(current);
        const customer = await save({ ...current, archivedAt: ctx.clock.now() });
        await emit(input.businessId, 'customer.archived', { customerId: customer.id });
        return { customer };
      });
    },
    'customers.reactivate': async (raw) => {
      const operation = customersContract['customers.reactivate'];
      const input = operation.input.parse(raw);
      return runCommand(operation, input, async () => {
        const current = await requireCustomer(input.businessId, input.customerId);
        if (current.archivedAt === undefined) {
          throw new CommandError('invalid', `Customer ${current.id} is not archived`);
        }
        const rest: Customer = { ...current };
        delete rest.archivedAt;
        const customer = await save(rest);
        await emit(input.businessId, 'customer.reactivated', { customerId: customer.id });
        return { customer };
      });
    },
    'customers.setNextStep': async (raw) => {
      const operation = customersContract['customers.setNextStep'];
      const input = operation.input.parse(raw);
      return runCommand(operation, input, async () => {
        const current = await requireCustomer(input.businessId, input.customerId);
        requireActive(current);
        const { nextStep: previous, ...rest } = current;
        const customer = await save(
          input.nextStep === null ? rest : { ...rest, nextStep: input.nextStep },
        );
        await emit(input.businessId, 'customer.next_step_set', {
          customerId: customer.id,
          due: input.nextStep?.due ?? null,
          cleared: input.nextStep === null,
          replaced: previous !== undefined,
        });
        return { customer };
      });
    },
    'customers.contacts.add': async (raw) => {
      const operation = customersContract['customers.contacts.add'];
      const input = operation.input.parse(raw);
      return runCommand(operation, input, async () => {
        const customer = await requireCustomer(input.businessId, input.customerId);
        requireActive(customer);
        const existing = await contactsOf(input.businessId, customer.id);
        checkPrimary([...existing, input.contact]);
        const contact: Contact = {
          id: ctx.ids.next(),
          businessId: input.businessId,
          customerId: customer.id,
          ...input.contact,
          ...stamps(),
        };
        await contacts.add(contact);
        await emit(input.businessId, 'customer_contact.added', {
          customerId: customer.id,
          contactId: contact.id,
        });
        return { contact };
      });
    },
    'customers.contacts.update': async (raw) => {
      const operation = customersContract['customers.contacts.update'];
      const input = operation.input.parse(raw);
      return runCommand(operation, input, async () => {
        const current = await requireRow(contacts, input.businessId, input.contactId, 'Contact');
        const customer = await requireCustomer(input.businessId, current.customerId);
        requireActive(customer);
        const others = (await contactsOf(input.businessId, customer.id)).filter(
          (contact) => contact.id !== current.id,
        );
        checkPrimary([...others, input.contact]);
        const contact: Contact = {
          id: current.id,
          businessId: current.businessId,
          customerId: current.customerId,
          createdAt: current.createdAt,
          ...input.contact,
          updatedAt: ctx.clock.now(),
        };
        await contacts.put(contact);
        await emit(input.businessId, 'customer_contact.updated', {
          customerId: customer.id,
          contactId: contact.id,
        });
        return { contact };
      });
    },
    'customers.contacts.remove': async (raw) => {
      const operation = customersContract['customers.contacts.remove'];
      const input = operation.input.parse(raw);
      return runCommand(operation, input, async () => {
        const current = await requireRow(contacts, input.businessId, input.contactId, 'Contact');
        const customer = await requireCustomer(input.businessId, current.customerId);
        requireActive(customer);
        const now = ctx.clock.now();
        await contacts.put({ ...current, deletedAt: now, updatedAt: now });
        await emit(input.businessId, 'customer_contact.removed', {
          customerId: customer.id,
          contactId: current.id,
        });
        return {};
      });
    },
    'customers.notes.add': async (raw) => {
      const operation = customersContract['customers.notes.add'];
      const input = operation.input.parse(raw);
      return runCommand(operation, input, async () => {
        const customer = await requireCustomer(input.businessId, input.customerId);
        // A note is history: it may be written for an archived customer too.
        const note: Note = {
          id: ctx.ids.next(),
          businessId: input.businessId,
          customerId: customer.id,
          kind: input.kind,
          at: input.at,
          text: input.text,
          authorId: ctx.actor,
          ...stamps(),
        };
        await notes.add(note);
        await emit(input.businessId, 'customer_note.added', {
          customerId: customer.id,
          noteId: note.id,
          kind: note.kind,
        });
        return { note };
      });
    },
    'customers.import': async (raw) => {
      const operation = customersContract['customers.import'];
      const input = operation.input.parse(raw);
      return runCommand(operation, input, async () => {
        const customerIds: Id[] = [];
        for (const row of input.rows) {
          const { customer } = await addCustomer(
            input.businessId,
            row.customer,
            row.contacts,
            row.notes,
            row.nextStep,
          );
          customerIds.push(customer.id);
        }
        return { customerIds };
      });
    },
    'customers.list': async (raw) => {
      const input = customersContract['customers.list'].input.parse(raw);
      const all = alive(await customers.ofBusiness(input.businessId));
      const shown = all.filter(
        (customer) =>
          (input.includeArchived === true || customer.archivedAt === undefined) &&
          (input.kinds === undefined || input.kinds.includes(customer.kind)),
      );
      const needle = searchKey(input.search ?? '').trim();
      if (needle === '') {
        return { customers: shown.sort(byName) };
      }
      const people = alive(await contacts.ofBusiness(input.businessId));
      const contactText = new Map<Id, string>();
      for (const contact of people) {
        const before = contactText.get(contact.customerId) ?? '';
        contactText.set(
          contact.customerId,
          `${before} ${contact.givenName ?? ''} ${contact.familyName}`,
        );
      }
      const matches = shown.filter((customer) =>
        searchKey(
          [
            customer.name,
            customer.givenName,
            customer.reference,
            customer.sector,
            customer.address?.city,
            contactText.get(customer.id),
          ]
            .filter((part) => part !== undefined)
            .join(' '),
        ).includes(needle),
      );
      return { customers: matches.sort(byName) };
    },
    'customers.get': async (raw) => {
      const input = customersContract['customers.get'].input.parse(raw);
      const customer = await requireCustomer(input.businessId, input.customerId);
      const listed = (await contactsOf(input.businessId, customer.id)).sort((a, b) =>
        a.primary !== b.primary ? (a.primary ? -1 : 1) : a.createdAt < b.createdAt ? -1 : 1,
      );
      const written = alive(await notes.ofBusiness(input.businessId))
        .filter((note) => note.customerId === customer.id)
        .sort((a, b) => (a.at !== b.at ? (a.at < b.at ? 1 : -1) : a.id < b.id ? 1 : -1));
      return { customer, contacts: listed, notes: written };
    },
    'customers.dueSteps': async (raw) => {
      const input = customersContract['customers.dueSteps'].input.parse(raw);
      const until: LocalDate = input.until;
      const steps: DueStep[] = alive(await customers.ofBusiness(input.businessId))
        .filter(
          (customer): customer is Customer & { nextStep: NonNullable<Customer['nextStep']> } =>
            customer.archivedAt === undefined &&
            customer.nextStep !== undefined &&
            customer.nextStep.due <= until,
        )
        .sort((a, b) =>
          a.nextStep.due !== b.nextStep.due
            ? a.nextStep.due < b.nextStep.due
              ? -1
              : 1
            : byName(a, b),
        )
        .map((customer) => ({
          customerId: customer.id,
          name: customer.name,
          ...(customer.givenName === undefined ? {} : { givenName: customer.givenName }),
          nextStep: customer.nextStep,
        }));
      return { steps };
    },
  };
}
