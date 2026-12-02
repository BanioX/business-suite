import { defineModule } from '@onestrand/manifest';
import { CUSTOMERS_EVENT_TYPES, customersContract } from './contract';
import { customersFeatureEntries } from './entries';
import { customersTables } from './model';
import { createCustomersUseCases } from './use-cases';

/**
 * The customers as a module of the platform: an edition names it in `modules` and gets its
 * tables, operations, function and events (manifest, rule 5).
 */
export const customersModule = defineModule({
  id: 'customers',
  tables: customersTables,
  contract: customersContract,
  useCases: createCustomersUseCases,
  catalog: customersFeatureEntries,
  events: CUSTOMERS_EVENT_TYPES,
});
