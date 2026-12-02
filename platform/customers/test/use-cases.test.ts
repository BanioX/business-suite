import { describe, expect, it } from 'vitest';
import type { Contact, Customer, DueStep, Note } from '../src';
import { contactsTable, notesTable, searchKey } from '../src';
import { call, codeOf, seed, type World } from './support';
import type { RunningEdition } from '@onestrand/manifest';

const company = { kind: 'company', name: 'Beispiel Treuhand GmbH', documentLanguage: 'de' };

function base(world: World) {
  return { commandId: world.cmd(), businessId: world.businessId };
}

async function create(
  running: RunningEdition,
  world: World,
  customer: Record<string, unknown>,
  contacts: Record<string, unknown>[] = [],
): Promise<{ customer: Customer; contacts: Contact[] }> {
  return (await call(running, 'customers.create', { ...base(world), customer, contacts })) as {
    customer: Customer;
    contacts: Contact[];
  };
}

async function names(running: RunningEdition, world: World, input: Record<string, unknown> = {}) {
  const { customers } = (await call(running, 'customers.list', {
    businessId: world.businessId,
    ...input,
  })) as { customers: Customer[] };
  return customers.map(({ name }) => name);
}

async function get(running: RunningEdition, world: World, customerId: string) {
  return (await call(running, 'customers.get', { businessId: world.businessId, customerId })) as {
    customer: Customer;
    contacts: Contact[];
    notes: Note[];
  };
}

describe('customers and their contacts', () => {
  it('creates a customer with contacts, lists by name without regard to accents, primary contact first', async () => {
    const { world, owner } = await seed();
    const { customer } = await create(owner, world, company, [
      { familyName: 'Muster', givenName: 'Lea', primary: false },
      { familyName: 'Beispiel', givenName: 'Noah', primary: true },
    ]);
    await create(owner, world, {
      kind: 'company',
      name: 'Ärztehaus Beispiel',
      documentLanguage: 'de',
    });
    await create(owner, world, {
      kind: 'private',
      name: 'Zbinden',
      givenName: 'Mia',
      documentLanguage: 'fr',
    });

    expect(await names(owner, world)).toEqual([
      'Ärztehaus Beispiel',
      'Beispiel Treuhand GmbH',
      'Zbinden',
    ]);
    const read = await get(owner, world, customer.id);
    expect(read.contacts.map(({ familyName }) => familyName)).toEqual(['Beispiel', 'Muster']);
    expect(read.customer.createdAt).toBe(world.clock.now());
  });

  it('refuses a second primary contact, at creation and when adding', async () => {
    const { world, owner } = await seed();
    expect(
      await codeOf(
        create(owner, world, company, [
          { familyName: 'Eins', primary: true },
          { familyName: 'Zwei', primary: true },
        ]),
      ),
    ).toBe('customers.second_primary');
    expect(await names(owner, world)).toEqual([]);

    const { customer } = await create(owner, world, company, [
      { familyName: 'Eins', primary: true },
    ]);
    const add = call(owner, 'customers.contacts.add', {
      ...base(world),
      customerId: customer.id,
      contact: { familyName: 'Zwei', primary: true },
    });
    expect(await codeOf(add)).toBe('customers.second_primary');
  });

  it('replaces the entered fields on update, clears what is left out, and keeps the next step', async () => {
    const { world, owner } = await seed();
    const { customer } = await create(owner, world, {
      ...company,
      phone: '044 000 00 00',
      sector: 'Treuhand',
    });
    await call(owner, 'customers.setNextStep', {
      ...base(world),
      customerId: customer.id,
      nextStep: { title: 'Offerte nachfassen', due: '2026-12-04' },
    });
    await call(owner, 'customers.update', {
      ...base(world),
      customerId: customer.id,
      customer: { ...company, name: 'Beispiel Treuhand AG' },
    });
    const { customer: read } = await get(owner, world, customer.id);
    expect(read.name).toBe('Beispiel Treuhand AG');
    expect(read.phone).toBeUndefined();
    expect(read.sector).toBeUndefined();
    expect(read.nextStep).toEqual({ title: 'Offerte nachfassen', due: '2026-12-04' });
  });

  it('removes a contact from the customer but keeps its row', async () => {
    const { world, owner } = await seed();
    const { customer, contacts } = await create(owner, world, company, [
      { familyName: 'Muster', primary: true },
    ]);
    const [contact] = contacts;
    if (contact === undefined) throw new Error('the contact was not created');
    await call(owner, 'customers.contacts.remove', { ...base(world), contactId: contact.id });
    expect((await get(owner, world, customer.id)).contacts).toEqual([]);
    const row = await world.storage.table(contactsTable).get(contact.id);
    expect(row?.deletedAt).toBe(world.clock.now());
  });
});

describe('archive', () => {
  it('hides an archived customer, refuses changes until it is brought back', async () => {
    const { world, owner } = await seed();
    const { customer } = await create(owner, world, company);
    await call(owner, 'customers.archive', { ...base(world), customerId: customer.id });

    expect(await names(owner, world)).toEqual([]);
    expect(await names(owner, world, { includeArchived: true })).toEqual([
      'Beispiel Treuhand GmbH',
    ]);
    const update = call(owner, 'customers.update', {
      ...base(world),
      customerId: customer.id,
      customer: company,
    });
    expect(await codeOf(update)).toBe('customers.archived');

    await call(owner, 'customers.reactivate', { ...base(world), customerId: customer.id });
    expect(await names(owner, world)).toEqual(['Beispiel Treuhand GmbH']);
    const again = call(owner, 'customers.reactivate', { ...base(world), customerId: customer.id });
    expect(await codeOf(again)).toBe('invalid');
  });
});

describe('next steps and notes', () => {
  it('lists the next steps due by a day, earliest first, without archived customers', async () => {
    const { world, owner } = await seed();
    const step = async (name: string, due: string) => {
      const { customer } = await create(owner, world, { ...company, name });
      await call(owner, 'customers.setNextStep', {
        ...base(world),
        customerId: customer.id,
        nextStep: { title: `Anrufen ${name}`, due },
      });
      return customer.id;
    };
    await step('Später', '2026-12-10');
    await step('Heute', '2026-12-02');
    await step('Überfällig', '2026-11-28');
    const archived = await step('Archiviert', '2026-11-30');
    await call(owner, 'customers.archive', { ...base(world), customerId: archived });

    const { steps } = (await call(owner, 'customers.dueSteps', {
      businessId: world.businessId,
      until: '2026-12-02',
    })) as { steps: DueStep[] };
    expect(steps.map(({ name, nextStep }) => `${nextStep.due} ${name}`)).toEqual([
      '2026-11-28 Überfällig',
      '2026-12-02 Heute',
    ]);
  });

  it('clears a next step with null', async () => {
    const { world, owner } = await seed();
    const { customer } = await create(owner, world, company);
    const set = (nextStep: unknown) =>
      call(owner, 'customers.setNextStep', { ...base(world), customerId: customer.id, nextStep });
    await set({ title: 'Anrufen', due: '2026-12-01' });
    await set(null);
    expect((await get(owner, world, customer.id)).customer.nextStep).toBeUndefined();
  });

  it('appends notes with their author, newest moment first, and never changes one', async () => {
    const { world, owner } = await seed();
    const { customer } = await create(owner, world, company);
    const note = (at: string, text: string) =>
      call(owner, 'customers.notes.add', {
        ...base(world),
        customerId: customer.id,
        kind: 'call',
        at,
        text,
      }) as Promise<{ note: Note }>;
    await note('2026-12-01T08:00:00.000Z', 'Erstes Gespräch');
    const { note: second } = await note('2026-12-02T09:30:00.000Z', 'Offerte besprochen');

    const read = await get(owner, world, customer.id);
    expect(read.notes.map(({ text }) => text)).toEqual(['Offerte besprochen', 'Erstes Gespräch']);
    expect(second.authorId).toBe(world.ownerId);
    await expect(
      world.storage.table(notesTable).put({ ...second, text: 'geändert' }),
    ).rejects.toThrow();
  });
});

describe('search', () => {
  it('finds by city without accents and by the name of a contact', async () => {
    const { world, owner } = await seed();
    await create(owner, world, { ...company, address: { city: 'Zürich' } });
    await create(
      owner,
      world,
      { kind: 'company', name: 'Hauswartung Beispiel', documentLanguage: 'de' },
      [{ familyName: 'Rüegg', primary: true }],
    );
    expect(await names(owner, world, { search: 'zurich' })).toEqual(['Beispiel Treuhand GmbH']);
    expect(await names(owner, world, { search: 'RUEGG' })).toEqual(['Hauswartung Beispiel']);
    expect(await names(owner, world, { search: 'rüegg' })).toEqual(['Hauswartung Beispiel']);
    expect(searchKey('Rüegg')).toBe('ruegg');
  });
});

describe('import', () => {
  it('writes every row with its contacts, notes and next step', async () => {
    const { world, owner } = await seed();
    const { customerIds } = (await call(owner, 'customers.import', {
      ...base(world),
      rows: [
        {
          customer: company,
          contacts: [{ familyName: 'Muster', primary: true }],
          notes: ['Stand: Offerte'],
          nextStep: { title: 'Nachfassen', due: '2026-12-03' },
        },
        { customer: { ...company, name: 'Zweite GmbH' }, contacts: [], notes: [] },
      ],
    })) as { customerIds: string[] };
    expect(customerIds).toHaveLength(2);
    const first = await get(owner, world, customerIds[0] ?? '');
    expect(first.contacts).toHaveLength(1);
    expect(first.notes.map(({ text }) => text)).toEqual(['Stand: Offerte']);
    expect(first.customer.nextStep?.due).toBe('2026-12-03');
  });

  it('writes no row when one row is refused', async () => {
    const { world, owner } = await seed();
    const refused = call(owner, 'customers.import', {
      ...base(world),
      rows: [
        { customer: company, contacts: [], notes: [] },
        {
          customer: { ...company, name: 'Zweite GmbH' },
          contacts: [
            { familyName: 'Eins', primary: true },
            { familyName: 'Zwei', primary: true },
          ],
          notes: [],
        },
      ],
    });
    expect(await codeOf(refused)).toBe('customers.second_primary');
    expect(await names(owner, world, { includeArchived: true })).toEqual([]);
  });
});

describe('rights and businesses', () => {
  it('lets a person who may only view read, and refuses her a change', async () => {
    const { world, owner, other } = await seed({
      type: 'custom',
      levels: { customers: 'view' },
      rights: [],
    });
    await create(owner, world, company);
    expect(await names(other, world)).toEqual(['Beispiel Treuhand GmbH']);
    expect(await codeOf(create(other, world, company))).toBe('forbidden');
  });

  it('does not hand out a customer of another business', async () => {
    const { world, owner } = await seed();
    const { customer } = await create(owner, world, company);
    const { businessId: otherBusiness } = await world.addBusiness({ name: 'Betrieb Beispiel' });
    const read = call(owner, 'customers.get', {
      businessId: otherBusiness,
      customerId: customer.id,
    });
    expect(['not_found', 'forbidden']).toContain(await codeOf(read));
  });
});
