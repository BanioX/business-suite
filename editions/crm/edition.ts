import { customersModule } from '@onestrand/customers';
import { customersWeb } from '@onestrand/customers/web';
import { defineEdition } from '@onestrand/manifest';
import { editionPartsOf } from '@onestrand/shell';

/**
 * «Onestrand CRM» (decision S-31, order A-01): the customers of a business on its own device,
 * built from the same platform as «Vor Ort». It composes the business and the customers; no
 * industry. Onestrand keeps its own customers in it first.
 *
 * The names below are frozen, as in the register `registry/names.json` (suite ADR-0008): the
 * database, the prefix of every key on the device, the format of the backup and the name of its
 * envelope never change once the edition has shipped.
 */
const web = editionPartsOf([customersWeb]);

export const edition = defineEdition({
  id: 'crm',
  database: 'crm',
  storagePrefix: 'crm:',
  backupFormat: 'crm-backup',
  backupVersion: 1,
  title: 'Onestrand CRM',
  industries: [],
  modules: [customersModule],
  texts: web.texts,
  lexicon: { industries: web.terms },
});

/** The name of the envelope around a backup that a password protects (`createBackupCipher`); frozen like the format. */
export const envelopeFormat = 'crm-encrypted';

/** The web halves of the edition: the pages of the customers. */
export const industriesWeb = [customersWeb] as const;
