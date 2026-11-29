// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { edition, envelopeFormat } from '../edition';

/**
 * The names of an edition never change once it has shipped (suite ADR-0008): a device opens an
 * empty database under another name, and a backup is no longer read. They stand in the register
 * `registry/names.json`, as frozen, and the edition must say exactly those.
 */
interface Entry {
  readonly kind: string;
  readonly name: string;
  readonly owner: string;
  readonly status: string;
}
const register = JSON.parse(
  readFileSync(fileURLToPath(new URL('../../../registry/names.json', import.meta.url)), 'utf8'),
) as { names: Entry[] };
const frozen = (kind: string) =>
  register.names.filter((entry) => entry.kind === kind && entry.owner === 'edition:field');

describe('the frozen names of the edition', () => {
  it.each([
    ['edition', edition.id],
    ['database', edition.database],
    ['storage_prefix', edition.storagePrefix],
    ['backup_format', edition.backupFormat],
    ['envelope_format', envelopeFormat],
  ])('says the %s the register froze: %s', (kind, name) => {
    expect(frozen(kind).map((entry) => entry.name)).toEqual([name]);
    expect(frozen(kind)[0]?.status).toBe('active');
  });
});
