import { defineEdition } from '@onestrand/manifest';
import { editionPartsOf } from '@onestrand/shell';
import { muster } from '@onestrand-industry/muster';
import { musterWeb } from '@onestrand-industry/muster-web';

/**
 * «Vor Ort», the first edition of the suite (working title; the name and the symbol are decision
 * S-05 of Alban). It composes the platform and one industry, the reference industry `muster`:
 * what a real edition does with its own industry, so the whole path from register to screen is
 * proven before any trade builds on it.
 *
 * The four names below are frozen, as in the register `registry/names.json` (suite ADR-0008): the
 * database, the prefix of every key on the device, the format of the backup and the name of its
 * envelope never change once an edition has shipped, or a device opens an empty database and a
 * backup is no longer read. The brand may change; these do not.
 */
const web = editionPartsOf([musterWeb]);

export const edition = defineEdition({
  id: 'field',
  database: 'field',
  storagePrefix: 'field:',
  backupFormat: 'field-backup',
  backupVersion: 1,
  title: 'Vor Ort',
  industries: [muster],
  texts: web.texts,
  lexicon: { industries: web.terms },
});

/** The name of the envelope around a backup that a password protects (`createBackupCipher`); frozen like the format. */
export const envelopeFormat = 'field-encrypted';

/** The industries of the edition with their web halves, the one list that grows by hand besides `industries`. */
export const industriesWeb = [musterWeb] as const;
