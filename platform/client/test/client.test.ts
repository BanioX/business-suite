import { CommandError } from '@onestrand/contract';
import { describe, expect, expectTypeOf, it } from 'vitest';
import { createClient, createInvoker, inProcessTransport, type Client } from '../src';
import { notesContract, setup } from './fixtures';

async function eventTypes(t: { snapshot: () => Promise<{ events: readonly { type: string }[] }> }) {
  return (await t.snapshot()).events.map((event) => event.type);
}

async function build() {
  const { t, useCases } = await setup();
  const transport = inProcessTransport(useCases);
  const client = createClient(notesContract, transport, { businessId: t.businessId, ids: t.ids });
  return { t, useCases, transport, client };
}

describe('the client of a contract', () => {
  it('calls every operation, nested by the segments of its name, typed from the contract', async () => {
    const { t, client } = await build();
    const { note } = await client.notes.add({ text: 'Schlüssel abgeholt' });
    expectTypeOf(note.text).toBeString();
    expect(note).toMatchObject({ businessId: t.businessId, text: 'Schlüssel abgeholt' });
    expect(await client.notes.get({ noteId: note.id })).toEqual({ note });
    expect(await client.notes.pins.add({ noteId: note.id })).toEqual({});
    expect(await eventTypes(t)).toEqual(['note.added', 'note.pinned']);
  });

  it('takes the type of every call from the contract', () => {
    type NotesClient = Client<typeof notesContract>;
    expectTypeOf<NotesClient>().toHaveProperty('notes');
    expectTypeOf<NotesClient['notes']>().toHaveProperty('add');
    expectTypeOf<NotesClient['notes']>().toHaveProperty('pins');
    expectTypeOf<NotesClient['notes']['add']>().parameter(0).toEqualTypeOf<{ text: string }>();
    expectTypeOf<NotesClient['notes']['get']>().parameters.toEqualTypeOf<[{ noteId: string }]>();
  });

  it('cannot call an operation that does not exist: not by type, not at run time', async () => {
    const { client, transport, t } = await build();
    // @ts-expect-error the contract has no `notes.remove`
    const remove: unknown = client.notes.remove;
    expect(remove).toBeUndefined();
    // @ts-expect-error no namespace `customers`
    const customers: unknown = client.customers;
    expect(customers).toBeUndefined();
    const invoke = createInvoker(notesContract, transport, {
      businessId: t.businessId,
      ids: t.ids,
    });
    await expect(invoke('notes.remove', {})).rejects.toMatchObject({
      name: 'CommandError',
      code: 'not_found',
    });
    // Even a name that exists on every object is no operation.
    await expect(invoke('toString', {})).rejects.toMatchObject({ code: 'not_found' });
  });

  it('refuses a wrong input by type and at run time, and sends nothing', async () => {
    const { t, client, useCases } = await build();
    // @ts-expect-error `text` is a string
    await expect(client.notes.add({ text: 5 })).rejects.toMatchObject({ code: 'invalid' });
    // @ts-expect-error `text` is missing
    await expect(client.notes.add({})).rejects.toMatchObject({ code: 'invalid' });
    // @ts-expect-error an unknown field
    const { note } = await client.notes.add({ text: 'ok', extra: 1 });
    expect(note.text).toBe('ok');
    await expect(client.notes.add({ text: '' })).rejects.toBeInstanceOf(CommandError);
    expect(await eventTypes(t)).toHaveLength(1);
    expect(Object.keys(useCases)).toHaveLength(3);
  });

  it('does not let the caller choose the business or smuggle the ids', async () => {
    const { client, t } = await build();
    const other = await t.addBusiness();
    await expect(
      // @ts-expect-error the client sets the business
      client.notes.add({ text: 'x', businessId: other.businessId }),
    ).rejects.toMatchObject({ code: 'invalid' });
    await expect(
      // @ts-expect-error the id goes in the options
      client.notes.add({ text: 'x', commandId: t.cmd() }),
    ).rejects.toMatchObject({ code: 'invalid' });
    await expect(client.notes.add('x' as never)).rejects.toMatchObject({ code: 'invalid' });
    expect(await eventTypes(t)).toHaveLength(0);
  });

  it('binds the invoker to its business even when the caller forges one', async () => {
    const { t } = await build();
    const other = await t.addBusiness();
    const seen: unknown[] = [];
    const invoke = createInvoker(
      notesContract,
      { send: (request) => (seen.push(request.input), Promise.resolve({})) },
      { businessId: t.businessId },
    );
    expect(invoke.businessId).toBe(t.businessId);
    const noteId = t.ids.next();
    await expect(
      invoke('notes.get', { noteId, businessId: other.businessId }),
    ).rejects.toMatchObject({ code: 'invalid' });
    expect(seen).toEqual([]);
    await invoke('notes.get', { noteId }).catch(() => undefined);
    expect(seen).toEqual([{ noteId, businessId: t.businessId }]);
  });

  it('sends what the schema accepted, never a key it does not know', async () => {
    const { t } = await build();
    const seen: Record<string, unknown>[] = [];
    const invoke = createInvoker(
      notesContract,
      {
        send: (request) => (seen.push(request.input), Promise.resolve({ note: { id: 'x' } })),
      },
      { businessId: t.businessId, ids: t.ids },
    );
    await invoke('notes.add', { text: 'ok', extra: 1 }).catch(() => undefined);
    expect(seen).toHaveLength(1);
    expect(seen[0]).not.toHaveProperty('extra');
    expect(seen[0]).toMatchObject({ text: 'ok', businessId: t.businessId });
  });

  it('repeats a command safely by its commandId', async () => {
    const { client, t } = await build();
    const commandId = t.cmd();
    const first = await client.notes.add({ text: 'Einmal' }, { commandId });
    const again = await client.notes.add({ text: 'Anderer Text' }, { commandId });
    expect(again).toEqual(first);
    expect(await eventTypes(t)).toHaveLength(1);
    // A query takes no options.
    // @ts-expect-error a query has no commandId
    await client.notes.get({ noteId: first.note.id }, { commandId });
  });

  it('needs an id for a command, from the call or from the generator', async () => {
    const { t, useCases } = await setup();
    const bare = createClient(notesContract, inProcessTransport(useCases), {
      businessId: t.businessId,
    });
    await expect(bare.notes.add({ text: 'x' })).rejects.toBeInstanceOf(TypeError);
    const { note } = await bare.notes.add({ text: 'x' }, { commandId: t.cmd() });
    // A query needs none.
    expect(await bare.notes.get({ noteId: note.id })).toEqual({ note });
  });

  it('checks what comes back against the output schema', async () => {
    const { t } = await build();
    const client = createClient(
      notesContract,
      { send: () => Promise.resolve({ wrong: true }) },
      {
        businessId: t.businessId,
        ids: t.ids,
      },
    );
    await expect(client.notes.add({ text: 'x' })).rejects.toMatchObject({ code: 'invalid' });
  });

  it('reports an operation without a use case as not_found', async () => {
    const { t } = await build();
    const client = createClient(notesContract, inProcessTransport({}), {
      businessId: t.businessId,
      ids: t.ids,
    });
    await expect(client.notes.get({ noteId: t.ids.next() })).rejects.toMatchObject({
      code: 'not_found',
    });
  });

  it('refuses a contract it cannot turn into calls', async () => {
    const { t } = await build();
    const [add, get] = [notesContract['notes.add'], notesContract['notes.get']];
    const options = { businessId: t.businessId, ids: t.ids };
    const transport = { send: () => Promise.resolve({}) };
    expect(() => createClient({ 'notes.other': add }, transport, options)).toThrow(/not the name/);
    const asNamespace = { 'notes.add': add, 'notes.add.more': { ...get, name: 'notes.add.more' } };
    expect(() => createClient(asNamespace, transport, options)).toThrow(/same path/);
    const reverse = { 'notes.add.more': { ...get, name: 'notes.add.more' }, 'notes.add': add };
    expect(() => createClient(reverse, transport, options)).toThrow(/namespace and a call/);
  });

  it('gives a client that cannot be changed', async () => {
    const { client } = await build();
    expect(Object.isFrozen(client)).toBe(true);
    expect(Object.isFrozen(client.notes)).toBe(true);
    expect(Object.isFrozen(client.notes.pins)).toBe(true);
  });
});
