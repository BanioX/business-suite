import { OWNER_PROFILE, type Profile } from '@onestrand/access';
import { BusinessSchema, type Business, type Person } from '@onestrand/business';
import {
  command,
  commandBase,
  createCommandKit,
  query,
  queryBase,
  type ContractFragment,
} from '@onestrand/contract';
import { nameSchema, syncFields, type Id } from '@onestrand/core';
import { composeEdition, defineEdition, defineIndustry, startEdition } from '@onestrand/manifest';
import {
  alive,
  createBackupCipher,
  defineTable,
  type BackupDocument,
  type BusinessBase,
} from '@onestrand/storage';
import { createTestContext, type TestContext } from '@onestrand/testing';
import { webcrypto } from 'node:crypto';
import { z } from 'zod';
import type { CliIo } from '../src';

/**
 * A small made-up industry for the tests of the command line: a table of visits, one command, one
 * query. It stands for any industry; the real one, `muster`, is tried in tools/test/open-interface.
 */
const visits = defineTable({
  name: 'alpha_visits',
  schema: z.object({ ...syncFields, place: nameSchema(200) }),
  indexes: [],
  sensitivity: 'sensitive',
  sync: 'single_writer',
});

const contract = {
  'alpha.visits.add': command({
    name: 'alpha.visits.add',
    summary: 'Records a visit at a place.',
    access: { feature: 'alpha.visits', level: 'operate' },
    input: z.object({ ...commandBase, place: nameSchema(200) }),
    output: z.object({}),
  }),
  'alpha.visits.list': query({
    name: 'alpha.visits.list',
    summary: 'Lists the visits.',
    access: { feature: 'alpha.visits', level: 'view' },
    input: z.object({ ...queryBase, place: nameSchema(200).optional() }),
    output: z.object({ places: z.array(z.string()) }),
  }),
} as const satisfies ContractFragment;

export const alpha = defineIndustry({
  id: 'alpha',
  tables: [visits],
  contract,
  useCases: ({ ctx }) => {
    const { emit, runCommand, stamps } = createCommandKit(ctx);
    return {
      'alpha.visits.add': async (raw) => {
        const input = contract['alpha.visits.add'].input.parse(raw);
        return runCommand(contract['alpha.visits.add'], input, async () => {
          await ctx.storage.table(visits).add({
            id: ctx.ids.next(),
            businessId: input.businessId,
            place: input.place,
            ...stamps(),
          });
          await emit(input.businessId, 'alpha_visit.recorded');
          return {};
        });
      },
      'alpha.visits.list': async (raw) => {
        const input = contract['alpha.visits.list'].input.parse(raw);
        const rows = alive(await ctx.storage.table(visits).ofBusiness(input.businessId));
        return {
          places: rows
            .map((row) => row.place)
            .filter((place) => input.place === undefined || place === input.place),
        };
      },
    };
  },
  catalog: {
    groups: [{ id: 'alpha.visits' }],
    features: [{ id: 'alpha.visits', group: 'alpha.visits' }],
  },
  events: ['alpha_visit.recorded'],
});

export const edition = defineEdition({
  id: 'alpha',
  database: 'alpha',
  storagePrefix: 'alpha:',
  backupFormat: 'alpha-backup',
  backupVersion: 1,
  title: 'Alpha',
  industries: [alpha],
});
export const composed = composeEdition(edition);

export type World = TestContext<(typeof composed)['tables'], Business>;

export const PASSWORD = 'ein langes Passwort';

/** A business with an owner and a second person with the profile given, and three visits. */
export async function seed(second: Profile): Promise<{ world: World; document: BackupDocument }> {
  const world = await createTestContext({
    registry: composed.tables,
    business: (base: BusinessBase) => BusinessSchema.parse(base),
  });
  const put = async (id: Id, name: string, profile: Profile) => {
    const now = world.clock.now();
    const person: Person = {
      id,
      businessId: world.businessId,
      name,
      profile,
      active: true,
      createdAt: now,
      updatedAt: now,
    };
    await world.storage.table('people').put(person);
  };
  await put(world.ownerId, 'Person Muster', OWNER_PROFILE);
  await put(world.secondPersonId, 'Person Beispiel', second);
  const owner = startEdition(composed, {
    storage: world.storage,
    clock: world.clock,
    ids: world.ids,
    hasher: world.hasher,
    actor: world.ownerId,
  });
  const run = async (name: string, input: Record<string, unknown>) => {
    const useCase = owner.useCases[name];
    if (useCase === undefined) {
      throw new Error(`No operation ${name}`);
    }
    await useCase({ commandId: world.cmd(), businessId: world.businessId, ...input });
  };
  await run('business.features.switch', { featureId: 'alpha.visits', on: true });
  for (const place of ['Ort A', 'Ort, mit Komma', 'Ort "B"']) {
    await run('alpha.visits.add', { place });
  }
  const document = await owner.backups.exportBackup(world.storage, world.businessId, {
    clock: world.clock,
  });
  return { world, document };
}

export async function encrypted(document: BackupDocument, password = PASSWORD): Promise<string> {
  const cipher = createBackupCipher({ crypto: webcrypto, format: 'alpha-encrypted' });
  return cipher.encryptBackup(JSON.stringify(document), password);
}

/** An in-memory port: files by path, a line for the password, what was written and printed. */
export interface MemoryIo extends CliIo {
  files: Map<string, Uint8Array>;
  writes: string[];
  reads: string[];
  stdout: string[];
  stderr: string[];
  passwordReads: number;
}

export function memoryIo(
  files: Record<string, string>,
  password?: string,
  interactive = false,
): MemoryIo {
  const map = new Map(
    Object.entries(files).map(([path, text]) => [path, new TextEncoder().encode(text)]),
  );
  const io: MemoryIo = {
    files: map,
    writes: [],
    reads: [],
    stdout: [],
    stderr: [],
    passwordReads: 0,
    readFile: (path) => {
      io.reads.push(path);
      const found = map.get(path);
      return found === undefined
        ? Promise.reject(new Error('ENOENT: no such file'))
        : Promise.resolve(found);
    },
    interactive,
    exists: (path) => Promise.resolve(map.has(path)),
    realPath: (path) => Promise.resolve(path),
    writeFile: (path, text) => {
      if (map.has(path)) {
        return Promise.reject(
          Object.assign(new Error('EEXIST: file already exists'), { code: 'EEXIST' }),
        );
      }
      io.writes.push(path);
      map.set(path, new TextEncoder().encode(text));
      return Promise.resolve();
    },
    makeDir: () => Promise.resolve(),
    readPassword: () => {
      io.passwordReads += 1;
      return Promise.resolve(password);
    },
    out: (text) => io.stdout.push(text),
    err: (text) => io.stderr.push(text),
  };
  return io;
}
