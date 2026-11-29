import { businessContract, createAccessSource } from '@onestrand/business';
import type { AccessContext } from '@onestrand/access';
import type { Id } from '@onestrand/core';
import { composeEdition, startEdition, type RunningEdition } from '@onestrand/manifest';
import type { NewBusiness } from '@onestrand/shell';
import type { EditionData } from '@onestrand/web-data';
import { layOutMusterDemo } from '@onestrand-industry/muster';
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

/**
 * The demo business of the reference industry: made-up names, laid out through the operations of
 * the contract, so it passes the same guard as real work. Offered through `?demo` on the address
 * and only on a device that has no business yet: it never touches one that has.
 */
export async function layOutDemo(data: EditionData): Promise<{ businessId: Id; actor: Id }> {
  const actor = data.ids.next();
  const { businessId } = await layOutMusterDemo(runFor(data, actor).useCases, {
    ids: data.ids,
    clock: data.clock,
    features: composed.features,
  });
  return { businessId, actor };
}
