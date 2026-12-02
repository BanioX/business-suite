import type { FeatureEntries } from '@onestrand/features';

/**
 * What this package enters in the registers (suite ADR-0004). Ids are for ever: they stand in
 * `registry/names.json`, in the row of every business that switched the function on, in stored
 * profiles and in the keys of the catalogues.
 *
 * - The module `customers` with one function `customers`: the customers of the business with
 *   their contacts, notes and next step (P-22; S-29, point 2). It is not core: a business without
 *   customers of its own switches it off.
 * - No delicate right of its own: contact data of customers is `internal` (the people of the
 *   business see it, third parties do not). Access notes of a site are delicate, but they belong
 *   to `@onestrand/sites` (P-23).
 */

/** The id of the function every operation of this package names. */
export const CUSTOMERS_FEATURE = 'customers';

/** The module the function belongs to. */
export const CUSTOMERS_MODULE = 'customers';

export const customersFeatureEntries = {
  groups: [{ id: CUSTOMERS_MODULE }],
  features: [{ id: CUSTOMERS_FEATURE, group: CUSTOMERS_MODULE }],
} as const satisfies FeatureEntries;
