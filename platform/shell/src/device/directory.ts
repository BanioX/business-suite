import {
  listBusinesses,
  peopleTable,
  type Business,
  type BusinessListing,
} from '@onestrand/business';
import type { Id } from '@onestrand/core';
import { alive, type AnyTableRegistry, type Storage } from '@onestrand/storage';
import { DEVICE_NAMES, type DeviceStore } from '@onestrand/web-data';

/** A person who may act in a business: only the name, nothing else of the person. */
export interface DevicePerson {
  readonly id: Id;
  readonly name: string;
}

/** What a new business is made of: the answers of the setup, and the first person's name. */
export interface NewBusiness {
  readonly name: string;
  readonly ownerName: string;
  readonly kinds: readonly string[];
  readonly industries: readonly string[];
  readonly features: readonly string[];
}

/**
 * What the device knows of its businesses, before one is open: which are here, who works in
 * them, and how a new one is made. A port, because the choice of the business comes before the
 * data of a business (and so before the hooks): the edition builds it from its storage
 * (`createDeviceDirectory`) and gives `create`, which runs `business.create` with the id of the
 * first person as the acting one.
 */
export interface DeviceDirectory {
  businesses(): Promise<readonly BusinessListing[]>;
  /** The active people of a business, by name. */
  people(businessId: Id): Promise<readonly DevicePerson[]>;
  /** Makes a business with its first person; leaves nothing behind where it fails. Absent: this device cannot. */
  readonly create?: ((input: NewBusiness) => Promise<{ businessId: Id; actor: Id }>) | undefined;
}

/** The directory over the storage of the device: the businesses by name and their active people. */
export function createDeviceDirectory(
  storage: Storage<AnyTableRegistry, Business>,
  create?: DeviceDirectory['create'],
): DeviceDirectory {
  return {
    businesses: () => listBusinesses(storage),
    people: async (businessId) =>
      alive(await storage.table(peopleTable).ofBusiness(businessId))
        .filter((person) => person.active)
        .map(({ id, name }) => ({ id, name }))
        .sort((a, b) => a.name.localeCompare(b.name, 'de-CH')),
    create,
  };
}

/** What the device remembers of its choice: the open business, and who acts in it. */
export function readChoice(
  store: DeviceStore,
  businessId?: Id,
): { businessId: Id | undefined; actor: Id | undefined } {
  try {
    const open = store.get(DEVICE_NAMES.openBusiness) as Id | undefined;
    const id = businessId ?? open;
    return {
      businessId: open,
      actor: id === undefined ? undefined : (store.get(DEVICE_NAMES.actor(id)) as Id | undefined),
    };
  } catch {
    return { businessId: undefined, actor: undefined };
  }
}

/** Remembers the choice on the device (never in a backup, row SE-17). A business alone forgets nobody's name. */
export function rememberChoice(store: DeviceStore, choice: { businessId: Id; actor?: Id }): void {
  try {
    store.set(DEVICE_NAMES.openBusiness, choice.businessId);
    if (choice.actor !== undefined) {
      store.set(DEVICE_NAMES.actor(choice.businessId), choice.actor);
    }
  } catch {
    // The device refused to store it: the choice holds until the page closes, then it is asked again.
  }
}

/** What the start has to show before the app. */
export type EntryState =
  | { step: 'setup' }
  | { step: 'business'; businesses: readonly BusinessListing[] }
  | { step: 'who'; business: BusinessListing; people: readonly DevicePerson[] }
  | { step: 'ready'; businessId: Id; actor: Id };

/**
 * Where the start stands: no business means «Betrieb einrichten»; a business that is not open
 * (nothing remembered, or it was deleted) means «Welcher Betrieb?», except where only one is
 * here; a business without a person remembered, or one who is no longer in service, means
 * «Wer bist du?»; otherwise the app can start. Never opens a business by guessing among several.
 */
export async function resolveEntry(
  store: DeviceStore,
  directory: DeviceDirectory,
): Promise<EntryState> {
  const businesses = await directory.businesses();
  if (businesses.length === 0) {
    return { step: 'setup' };
  }
  const remembered = readChoice(store);
  const business =
    businesses.find((candidate) => candidate.id === remembered.businessId) ??
    (businesses.length === 1 ? businesses[0] : undefined);
  if (business === undefined) {
    return { step: 'business', businesses };
  }
  const people = await directory.people(business.id);
  const actor = readChoice(store, business.id).actor;
  if (actor !== undefined && people.some((person) => person.id === actor)) {
    return { step: 'ready', businessId: business.id, actor };
  }
  // One active person and nobody else to be: still asked once, so the choice is a person's own.
  return { step: 'who', business, people };
}
