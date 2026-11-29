import { render } from '@testing-library/react';
import { createAccessSource, businessContract, type Business } from '@onestrand/business';
import type { AccessContext } from '@onestrand/access';
import { DEFAULT_CURRENCY, type Id } from '@onestrand/core';
import { composeEdition, defineEdition, startEdition } from '@onestrand/manifest';
import { EditionShell, createShellRouter } from '@onestrand/shell';
import { createMemoryStorage, type AnyTableRegistry } from '@onestrand/storage';
import { fixedClock, sequentialIds, testHasher } from '@onestrand/testing';
import { createMemoryDeviceStore } from '@onestrand/web-data';
import { createBrowserDevice } from '@onestrand/web-device';
import { layOutMusterDemo, muster } from '@onestrand-industry/muster';
import { musterWeb } from '../src';

/**
 * A business in memory with the demo of `muster` laid out through its operations, and three
 * people to look at it with: the owner, a member of staff who may record entries and read none
 * of the others (the staff profile of the industry), and a person with no right in the journal.
 */
export async function makeWorld() {
  const edition = defineEdition({
    id: 'muster',
    database: 'muster',
    storagePrefix: 'muster:',
    backupFormat: 'muster-backup',
    backupVersion: 1,
    title: 'Muster',
    industries: [muster],
    texts: [musterWeb.messages],
  });
  const composed = composeEdition(edition);
  const clock = fixedClock('2026-11-28');
  const ids = sequentialIds(1);
  const ports = { hasher: testHasher, clock, ids };
  const storage = createMemoryStorage<AnyTableRegistry, Business>(composed.tables, ports);
  const ownerId = ids.next();
  const owner = startEdition(composed, { storage, ...ports, actor: ownerId });
  const { businessId } = await layOutMusterDemo(owner.useCases, {
    ids,
    clock,
    features: composed.features,
  });
  const call = (name: string, input: object) => {
    const run = owner.useCases[name];
    if (run === undefined) {
      throw new Error(name);
    }
    return run({ ...input, commandId: ids.next(), businessId });
  };
  const people = (await call('business.people.list', {})) as {
    people: { id: Id; name: string }[];
  };
  const staffId = people.people.find((person) => person.name === 'Person Beispiel')?.id;
  if (staffId === undefined) {
    throw new Error('The demo has no staff member');
  }
  const outsider = (await call('business.people.add', {
    name: 'Person Dritte',
    profile: { type: 'custom', levels: {}, rights: [] },
  })) as { person: { id: Id } };
  const actors = { owner: ownerId, staff: staffId, outsider: outsider.person.id };
  const store = createMemoryDeviceStore('muster:');

  function show(who: keyof typeof actors, path = '/') {
    const actor = actors[who];
    const running = startEdition(composed, { storage, ...ports, actor });
    const source = createAccessSource({ storage, features: composed.features, actor });
    const loadAccess = (): Promise<AccessContext> =>
      Promise.resolve(source({ operation: businessContract['business.get'], businessId }));
    return render(
      <EditionShell
        businessId={businessId}
        actor={actor}
        currency={DEFAULT_CURRENCY}
        clock={clock}
        ids={ids}
        useCases={running.useCases}
        features={composed.features}
        catalogue={composed.catalogue}
        deviceStore={store}
        device={createBrowserDevice()}
        rights={composed.rights}
        loadAccess={loadAccess}
        industries={[musterWeb]}
        appName="Muster"
        router={createShellRouter([musterWeb], { memory: [path] })}
      />,
    );
  }
  return { show, composed, businessId, actors };
}
