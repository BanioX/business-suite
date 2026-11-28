import { OWNER_PROFILE } from '@onestrand/access';
import { createToolbox, type WithheldTool } from '@onestrand/assistant';
import { BusinessSchema, type Person } from '@onestrand/business';
import { createClient, createInvoker, inProcessTransport } from '@onestrand/client';
import { runCli, type CliIo } from '@onestrand/cli';
import { CommandError } from '@onestrand/contract';
import { composeEdition, defineEdition, editionProblems, startEdition } from '@onestrand/manifest';
import type { BusinessBase } from '@onestrand/storage';
import { createTestContext } from '@onestrand/testing';
import {
  ENTRIES_FEATURE,
  entriesTable,
  muster,
  musterContract,
  musterTableAccess,
} from '@onestrand-industry/muster';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { REPO_ROOT } from '../src/repo-files.ts';

// The real proof of order W0-04: the open interface against the real reference industry. An edition
// of the business module and `muster` is started on the memory storage of the test kit; a client
// and a toolbox are made from its contract; one command and one query go through the client; and
// the toolbox says which operations of `muster` a model is offered. Then the command line reads
// the backup of that business. Nothing here is written into `platform/` or `industries/`.

const editionInput = {
  id: 'muster',
  database: 'muster',
  storagePrefix: 'muster:',
  backupFormat: 'muster-backup',
  backupVersion: 1,
  title: 'Muster',
  industries: [muster],
} as const;
const composed = composeEdition(defineEdition(editionInput));

const readSchema = (name: string) =>
  z.fromJSONSchema(
    JSON.parse(
      readFileSync(join(REPO_ROOT, `registry/schemas/${name}.schema.json`), 'utf8'),
    ) as Parameters<typeof z.fromJSONSchema>[0],
  );

describe('muster in an edition on the open interface', () => {
  let backupText = '';
  let businessId = '';

  beforeAll(() => {
    expect(
      editionProblems(defineEdition({ ...editionInput, texts: [] })).filter(
        (p) => p.code !== 'missing_text',
      ),
    ).toEqual([]);
  });

  async function start() {
    const world = await createTestContext({
      registry: composed.tables,
      business: (base: BusinessBase) => BusinessSchema.parse(base),
    });
    const now = world.clock.now();
    const person: Person = {
      id: world.ownerId,
      businessId: world.businessId,
      name: 'Person Muster',
      profile: OWNER_PROFILE,
      active: true,
      createdAt: now,
      updatedAt: now,
    };
    await world.storage.table('people').put(person);
    const running = startEdition(composed, {
      storage: world.storage,
      clock: world.clock,
      ids: world.ids,
      hasher: world.hasher,
      actor: world.ownerId,
    });
    // The client is typed by the fragment of muster; the transport is the whole started edition.
    const transport = inProcessTransport(running.useCases);
    const options = { businessId: world.businessId, ids: world.ids };
    const client = createClient(musterContract, transport, options);
    // The function is switched on through the contract of the whole edition, by name.
    await createInvoker(
      composed.contract,
      transport,
      options,
    )('business.features.switch', {
      featureId: ENTRIES_FEATURE,
      on: true,
    });
    return { world, running, client };
  }

  it('calls one command and one query of muster through the client, typed', async () => {
    const { world, running, client } = await start();
    const added = await client.muster.entries.add({ on: '2026-11-14', title: 'Rundgang' });
    expect(added.entry.title).toBe('Rundgang');
    const listed = await client.muster.entries.list({});
    expect(listed.entries.map((entry) => entry.title)).toEqual(['Rundgang']);
    // A wrong input is refused before it is sent.
    await expect(client.muster.entries.add({ on: 'gestern', title: 'x' })).rejects.toBeInstanceOf(
      CommandError,
    );
    // The same id twice: the stored result, no second entry.
    const options = { commandId: world.cmd() };
    const first = await client.muster.entries.add({ on: '2026-11-15', title: 'Zweiter' }, options);
    const again = await client.muster.entries.add({ on: '2026-11-15', title: 'Zweiter' }, options);
    expect(again).toEqual(first);
    expect((await client.muster.entries.list({})).entries).toHaveLength(2);
    // Not an operation of the contract: not a property of the client.
    expect(Reflect.get(client.muster.entries, 'delete')).toBeUndefined();
    businessId = world.businessId;
    backupText = JSON.stringify(
      await running.backups.exportBackup(world.storage, world.businessId, { clock: world.clock }),
    );
  });

  it('shows which operations of muster a model is offered: none, its journal is sensitive', () => {
    expect(entriesTable.sensitivity).toBe('sensitive');
    const toolbox = createToolbox({
      contract: composed.contract,
      exposure: {
        tables: muster.tables.map((table) => ({
          table,
          feature: musterTableAccess[table.name as keyof typeof musterTableAccess].feature,
        })),
      },
    });
    const own = toolbox.definitions.filter((definition) =>
      definition.operation.startsWith('muster.'),
    );
    expect(own.map((definition) => definition.operation).sort()).toEqual([
      'muster.entries.add',
      'muster.entries.list',
    ]);
    expect(own.every((definition) => 'withheld' in definition)).toBe(true);
    expect((own as WithheldTool[]).map((definition) => definition.withheld)).toEqual([
      'sensitive_table',
      'sensitive_table',
    ]);
    // One definition for every operation of the composed contract, and nothing of muster reaches a model.
    expect(toolbox.definitions).toHaveLength(Object.keys(composed.contract).length);
    const person = { profile: OWNER_PROFILE, features: [ENTRIES_FEATURE] };
    const offered = toolbox.offeredTo(person);
    expect(offered.some((tool) => tool.operation.startsWith('muster.'))).toBe(false);
    const forModel = JSON.stringify(toolbox.forModel(offered));
    expect(forModel).not.toContain('muster_entries');
    expect(forModel).not.toContain('muster.entries');
  });

  it('reads the backup of that business with the command line, and leaves the file as it was', async () => {
    const files = new Map([['muster.json', new TextEncoder().encode(backupText)]]);
    const before = backupText;
    const out: string[] = [];
    const io: CliIo = {
      readFile: (path) => {
        const found = files.get(path);
        return found === undefined ? Promise.reject(new Error('ENOENT')) : Promise.resolve(found);
      },
      writeFile: () => Promise.reject(new Error('no writes expected')),
      makeDir: () => Promise.reject(new Error('no writes expected')),
      exists: () => Promise.resolve(false),
      realPath: (path) => Promise.resolve(path),
      interactive: false,
      readPassword: () => Promise.resolve(undefined),
      out: (text) => out.push(text),
      err: (text) => out.push(text),
    };
    const run = (argv: string[]) => runCli(argv, io, { edition: composed });
    expect(await run(['backup', 'check', 'muster.json'])).toBe(0);
    out.length = 0;
    expect(await run(['backup', 'query', 'muster.json', 'muster.entries.list'])).toBe(0);
    const answer = JSON.parse(out.join('\n')) as { entries: { title: string }[] };
    expect(answer.entries.map((entry) => entry.title).sort()).toEqual(['Rundgang', 'Zweiter']);
    out.length = 0;
    expect(
      await run(['backup', 'export', 'muster.json', '--csv', '--table', 'muster_entries']),
    ).toBe(0);
    expect(out.join('\n')).toContain('Rundgang');
    out.length = 0;
    expect(await run(['backup', 'query', 'muster.json', 'muster.entries.add'])).toBe(2);
    expect(new TextDecoder().decode(files.get('muster.json'))).toBe(before);
    expect(businessId).not.toBe('');
  });
});

describe('the schemas of the manifests against muster and its edition', () => {
  const industry = readSchema('industry');
  const edition = readSchema('edition');
  const data = {
    id: muster.id,
    events: muster.events,
    templates: muster.templates,
    ruleSets: muster.ruleSets,
    ...(muster.demo === undefined ? {} : { demo: muster.demo }),
    catalog: muster.catalog,
  };

  it('fit muster: the data of its manifest', () => {
    const result = industry.safeParse(JSON.parse(JSON.stringify(data)));
    expect(result.success, JSON.stringify(result.error?.issues)).toBe(true);
  });

  it('fit the edition input of the test edition, with the industries as identifiers', () => {
    const asData = { ...editionInput, industries: [muster.id] };
    const result = edition.safeParse(asData);
    expect(result.success, JSON.stringify(result.error?.issues)).toBe(true);
  });

  it.each([
    ['an industry id with a capital', { ...data, id: 'Muster' }],
    ['a rule set without a source', { ...data, ruleSets: [{ id: 'muster.x', data: {} }] }],
    ['an event that is no type', { ...data, events: ['entry'] }],
    ['a demo without an owner', { ...data, demo: { businessName: 'Betrieb Muster' } }],
  ])('refuse a manifest with %s', (_what, broken) => {
    expect(industry.safeParse(JSON.parse(JSON.stringify(broken))).success).toBe(false);
  });

  it.each([
    ['a database that is not the id', { database: 'Muster' }],
    ['a prefix without the colon', { storagePrefix: 'muster' }],
    ['a format that is no backup', { backupFormat: 'muster' }],
    ['a version of 0', { backupVersion: 0 }],
    ['no industry', { industries: [] }],
    ['a field it does not know', { colour: 'red' }],
  ])('refuse an edition with %s', (_what, change) => {
    expect(edition.safeParse({ ...editionInput, industries: [muster.id], ...change }).success).toBe(
      false,
    );
  });
});
