import { OWNER_PROFILE, type Profile } from '@onestrand/access';
import { BusinessSchema, type Business, type Person } from '@onestrand/business';
import { CommandError } from '@onestrand/contract';
import type { Id } from '@onestrand/core';
import {
  composeEdition,
  defineEdition,
  startEdition,
  type ComposedEdition,
  type RunningEdition,
} from '@onestrand/manifest';
import type { BusinessBase } from '@onestrand/storage';
import { createTestContext, type TestContext } from '@onestrand/testing';
import { CUSTOMERS_FEATURE, customersModule } from '../src';

/** An edition for the tests only: the business and the customers, nothing else. */
export const composed: ComposedEdition = composeEdition(
  defineEdition({
    id: 'kunden',
    database: 'kunden',
    storagePrefix: 'kunden:',
    backupFormat: 'kunden-backup',
    backupVersion: 1,
    title: 'Kunden',
    industries: [],
    modules: [customersModule],
  }),
);

export type World = TestContext<ComposedEdition['tables'], Business>;

async function putPerson(world: World, id: Id, name: string, profile: Profile): Promise<void> {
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
}

export function startFor(world: World, actor: Id): RunningEdition {
  return startEdition(composed, {
    storage: world.storage,
    clock: world.clock,
    ids: world.ids,
    hasher: world.hasher,
    actor,
  });
}

/** Calls an operation of a started edition by its name. */
export function call(running: RunningEdition, name: string, input: unknown): Promise<unknown> {
  const useCase = running.useCases[name];
  if (useCase === undefined) {
    throw new Error(`The edition has no operation ${name}`);
  }
  return useCase(input);
}

/** The code of the `CommandError` a call is refused with; undefined if it went through. */
export async function codeOf(pending: Promise<unknown>): Promise<string | undefined> {
  try {
    await pending;
    return undefined;
  } catch (error) {
    return error instanceof CommandError ? error.code : String(error);
  }
}

/**
 * «Betrieb Muster» with its owner and a second person whose profile the test gives, and the
 * function of the customers switched on.
 */
export async function seed(
  second: Profile = { type: 'custom', levels: {}, rights: [] },
): Promise<{ world: World; owner: RunningEdition; other: RunningEdition }> {
  const world = await createTestContext({
    registry: composed.tables,
    today: '2026-12-02',
    business: (base: BusinessBase) => BusinessSchema.parse(base),
  });
  await putPerson(world, world.ownerId, 'Person Muster', OWNER_PROFILE);
  await putPerson(world, world.secondPersonId, 'Person Beispiel', second);
  const owner = startFor(world, world.ownerId);
  await call(owner, 'business.features.switch', {
    commandId: world.cmd(),
    businessId: world.businessId,
    featureId: CUSTOMERS_FEATURE,
    on: true,
  });
  return { world, owner, other: startFor(world, world.secondPersonId) };
}
