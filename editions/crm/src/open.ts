import { businessContract, createAccessSource } from '@onestrand/business';
import type { AccessContext } from '@onestrand/access';
import { addDays, type Id } from '@onestrand/core';
import { composeEdition, startEdition, type RunningEdition } from '@onestrand/manifest';
import type { NewBusiness } from '@onestrand/shell';
import type { EditionData } from '@onestrand/web-data';
import { edition } from '../edition';

/** The edition, composed once: tables, registers, contract and catalogue. */
export const composed = composeEdition(edition);

/** The edition running on the open data, for the person acting. */
export function runFor(data: EditionData, actor: Id): RunningEdition {
  return startEdition(composed, { ...data, actor });
}

/** What the rights of the person acting in a business are, read again after every command. */
export function accessLoader(
  data: EditionData,
  businessId: Id,
  actor: Id,
): () => Promise<AccessContext> {
  const source = createAccessSource({ storage: data.storage, features: composed.features, actor });
  return () => Promise.resolve(source({ operation: businessContract['business.get'], businessId }));
}

/** A new business on this device with its first person as owner (the setup of the shell calls it). */
export async function createBusiness(
  data: EditionData,
  input: NewBusiness,
): Promise<{ businessId: Id; actor: Id }> {
  const actor = data.ids.next();
  const businessId = data.ids.next();
  const create = runFor(data, actor).useCases['business.create'];
  if (create === undefined) {
    throw new Error('The edition has no operation business.create');
  }
  await create({ ...input, commandId: data.ids.next(), businessId });
  return { businessId, actor };
}

/** Made-up customers of the demo business: no real names, no real numbers. */
const DEMO_CUSTOMERS = [
  {
    customer: {
      kind: 'company',
      name: 'Beispiel Treuhand GmbH',
      phone: '044 000 00 01',
      address: { street: 'Musterweg 12', postalCode: '8000', city: 'Beispielstadt' },
      documentLanguage: 'de',
    },
    contacts: [{ givenName: 'Lea', familyName: 'Muster', position: 'Inhaberin', primary: true }],
    note: 'Erstes Gespräch: braucht Rechnungen mit QR-Zahlteil.',
    step: { title: 'Offerte nachfassen', inDays: 0 },
  },
  {
    customer: {
      kind: 'company',
      name: 'Hauswartung Beispiel',
      phone: '031 000 00 02',
      address: { city: 'Musterdorf' },
      documentLanguage: 'de',
    },
    contacts: [],
    note: 'Möchte die App im Januar ansehen.',
    step: { title: 'Vorführung vereinbaren', inDays: 7 },
  },
  {
    customer: { kind: 'private', name: 'Beispiel', givenName: 'Noah', documentLanguage: 'fr' },
    contacts: [],
    note: 'Empfehlung aus dem Bekanntenkreis.',
    step: undefined,
  },
] as const;

/**
 * The demo business: made-up names, laid out through the operations of the contract, so it
 * passes the same guard as real work. Offered through `?demo` on the address and only on a
 * device that has no business yet: it never touches one that has.
 */
export async function layOutDemo(data: EditionData): Promise<{ businessId: Id; actor: Id }> {
  const actor = data.ids.next();
  const businessId = data.ids.next();
  const { useCases } = runFor(data, actor);
  const call = (name: string, input: Record<string, unknown>): Promise<unknown> => {
    const run = useCases[name];
    if (run === undefined) {
      return Promise.reject(new TypeError(`The edition has no operation ${name}`));
    }
    return run({ commandId: data.ids.next(), businessId, ...input });
  };
  const { all } = composed.features.propose({ kinds: [], answers: {} });
  await call('business.create', {
    name: 'Betrieb Beispiel',
    ownerName: 'Person Muster',
    industries: [],
    kinds: [],
    features: all,
  });
  const today = data.clock.today();
  for (const { customer, contacts, note, step } of DEMO_CUSTOMERS) {
    const created = (await call('customers.create', { customer, contacts })) as {
      customer: { id: Id };
    };
    const customerId = created.customer.id;
    await call('customers.notes.add', {
      customerId,
      kind: 'note',
      at: data.clock.now(),
      text: note,
    });
    if (step !== undefined) {
      await call('customers.setNextStep', {
        customerId,
        nextStep: { title: step.title, due: addDays(today, step.inDays) },
      });
    }
  }
  return { businessId, actor };
}
