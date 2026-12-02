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

/**
 * The question of the setup, asked in every edition that has the customers (no kind of business
 * switches the function on by itself, and an edition without an industry has no kind at all).
 */
export const KEEPS_CUSTOMERS_QUESTION = 'keeps_customers';

export const customersFeatureEntries = {
  groups: [{ id: CUSTOMERS_MODULE }],
  features: [{ id: CUSTOMERS_FEATURE, group: CUSTOMERS_MODULE }],
  questions: [
    {
      id: KEEPS_CUSTOMERS_QUESTION,
      answers: [
        { id: 'yes', enable: [CUSTOMERS_FEATURE] },
        { id: 'no', disable: [CUSTOMERS_FEATURE] },
      ],
    },
  ],
} as const satisfies FeatureEntries;
