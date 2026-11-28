import type { Business } from '@onestrand/business';
import type { Clock } from '@onestrand/contract';
import type { AnyTableRegistry, BackupCipher, BackupKit, Storage } from '@onestrand/storage';

/**
 * What the page «Daten» needs from the edition: the storage of the device, the backup kit with
 * its format, the password envelope and the table register. The edition builds it from what
 * `startEdition` and `openEditionData` returned; without it the page says that nothing can be
 * saved here. Pages never reach the storage in any other way (backup, restore, export, delete).
 */
export interface DataTools {
  readonly storage: Storage<AnyTableRegistry, Business>;
  readonly backups: BackupKit<AnyTableRegistry, Business>;
  /** The envelope around a backup that a password protects; its format name belongs to the edition. */
  readonly cipher: BackupCipher;
  readonly tables: AnyTableRegistry;
  /** The clock of the app: the time written into a backup. */
  readonly clock: Clock;
  /** The start of the name of a backup file, e.g. `sicherung`; the day and the extension follow. */
  readonly fileName: string;
  /** Reloads the app after a restore or a delete; `window.location.reload` where left out (a test gives its own). */
  readonly reload?: (() => void) | undefined;
}
