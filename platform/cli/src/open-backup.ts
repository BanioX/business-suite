import type { Business } from '@onestrand/business';
import type { Clock, IdGenerator } from '@onestrand/contract';
import { IdSchema, IsoDateTimeSchema, toLocalDate, type Id } from '@onestrand/core';
import { startEdition, type ComposedEdition, type RunningEdition } from '@onestrand/manifest';
import {
  createBackupCipher,
  createMemoryStorage,
  createWebCryptoHasher,
  InvalidEnvelopeError,
  WrongPasswordError,
  type AnyTableRegistry,
  type BackupCheck,
  type BackupKit,
  type Hasher,
  type Storage,
} from '@onestrand/storage';
import { webcrypto } from 'node:crypto';
import type { CliIo } from './io';
import { say } from './messages';

/** What the CLI needs to know about the edition whose backup it reads. */
export interface CliEnvironment {
  /** The edition, put together: its register of tables and its contract. */
  edition: ComposedEdition;
  /** The name of the envelope format of an encrypted backup. Default: `<id>-encrypted`. */
  envelopeFormat?: string;
}

/** The clock of the machine, in the form of the platform. */
export const systemClock: Clock = {
  now: () => IsoDateTimeSchema.parse(new Date().toISOString()),
  today: () => toLocalDate(new Date()),
};

/** Ids the CLI never needs: it runs no command, so a call is a bug and says so. */
export const noIds: IdGenerator = {
  next: () => {
    throw new Error('The command line makes no ids: it runs no command');
  },
};

/** Stands in for the person acting until the file is read; nothing guarded is called with it. */
const NOBODY: Id = IdSchema.parse('00000000-0000-7000-8000-000000000000');

export const hasher: Hasher = createWebCryptoHasher(webcrypto);

/** An empty storage of the edition's tables, and the edition started on it for one person. */
export function emptyStorage(edition: ComposedEdition): Storage<AnyTableRegistry, Business> {
  return createMemoryStorage<AnyTableRegistry, Business>(edition.tables, {
    hasher,
    clock: systemClock,
    ids: noIds,
  });
}

export function startFor(
  edition: ComposedEdition,
  storage: Storage<AnyTableRegistry, Business>,
  actor: Id = NOBODY,
): RunningEdition {
  return startEdition(edition, { storage, clock: systemClock, ids: noIds, hasher, actor });
}

/** A file that could not be opened as a backup, with the text for the person and the exit code. */
export interface OpenFailure {
  ok: false;
  exit: 1 | 2;
  message: string;
}

/** A file read as a backup. `check` is what the kit says; it may still hold problems. */
export interface OpenedBackup {
  ok: true;
  check: BackupCheck<AnyTableRegistry, Business>;
  /** The kit that checked it: `restoreBackup` takes only what the same kit checked. */
  kit: BackupKit<AnyTableRegistry, Business>;
}

function parseJson(text: string): { ok: true; value: unknown } | { ok: false } {
  try {
    return { ok: true, value: JSON.parse(text) as unknown };
  } catch {
    return { ok: false };
  }
}

/**
 * Reads the file the person named, opens the password envelope with a line of the standard input
 * if there is one, and has the kit of the edition check it. It reads; it writes nothing.
 */
export async function openBackup(
  environment: CliEnvironment,
  io: CliIo,
  path: string,
): Promise<OpenedBackup | OpenFailure> {
  const { edition } = environment;
  let bytes: Uint8Array;
  try {
    bytes = await io.readFile(path);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return { ok: false, exit: 2, message: say('cannotRead', { path, reason }) };
  }
  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return { ok: false, exit: 1, message: say('notJson') };
  }
  let parsed = parseJson(text);
  if (!parsed.ok) {
    return { ok: false, exit: 1, message: say('notJson') };
  }
  const cipher = createBackupCipher({
    crypto: webcrypto,
    format: environment.envelopeFormat ?? `${edition.edition.id}-encrypted`,
  });
  const envelope = cipher.readEnvelope(parsed.value);
  if (envelope === 'invalid') {
    return { ok: false, exit: 1, message: say('envelopeDamaged') };
  }
  if (envelope !== 'plain') {
    if (io.interactive) {
      io.err(say('passwordPrompt'));
    }
    const password = await io.readPassword();
    if (password === undefined || password === '') {
      return { ok: false, exit: 2, message: say('passwordMissing') };
    }
    try {
      parsed = parseJson(await cipher.decryptBackup(envelope, password));
    } catch (error) {
      if (error instanceof WrongPasswordError) {
        return { ok: false, exit: 1, message: say('wrongPassword') };
      }
      if (error instanceof InvalidEnvelopeError) {
        return { ok: false, exit: 1, message: say('envelopeDamaged') };
      }
      throw error;
    }
    if (!parsed.ok) {
      return { ok: false, exit: 1, message: say('notJson') };
    }
  }
  const { backups: kit } = startFor(edition, emptyStorage(edition));
  return { ok: true, check: await kit.checkBackup(parsed.value), kit };
}
