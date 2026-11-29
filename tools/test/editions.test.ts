import { describe, expect, it } from 'vitest';
import { editionIds, editionOf } from '../src/editions.ts';
import { REPO_ROOT } from '../src/repo-files.ts';

const manifest = {
  kind: 'edition',
  id: 'sample',
  database: 'sample',
  storagePrefix: 'sample:',
  backupFormat: 'sample-backup',
};

describe('the editions of the repository', () => {
  it('finds every directory under editions/ that has an edition.ts', () => {
    expect(editionIds(REPO_ROOT)).toContain('field');
  });

  it('reads the manifest and the envelope name an edition file exports', () => {
    const read = editionOf(
      { edition: manifest, envelopeFormat: 'sample-encrypted' },
      'sample',
      'editions/sample/edition.ts',
    );
    expect(read).toMatchObject({ id: 'sample', envelopeFormat: 'sample-encrypted' });
    expect(read.edition.database).toBe('sample');
  });

  it('refuses a file with no manifest, two, or one of another id', () => {
    const file = 'editions/sample/edition.ts';
    const envelopeFormat = 'sample-encrypted';
    expect(() => editionOf({ envelopeFormat }, 'sample', file)).toThrow(/exactly one manifest/);
    expect(() => editionOf({ a: manifest, b: manifest, envelopeFormat }, 'sample', file)).toThrow(
      /exactly one manifest/,
    );
    expect(() =>
      editionOf({ a: { ...manifest, id: 'other' }, envelopeFormat }, 'sample', file),
    ).toThrow(/exactly one manifest/);
  });

  it('refuses a file without the envelope name of its id', () => {
    const file = 'editions/sample/edition.ts';
    expect(() => editionOf({ a: manifest }, 'sample', file)).toThrow(/envelopeFormat/);
    expect(() =>
      editionOf({ a: manifest, envelopeFormat: 'other-encrypted' }, 'sample', file),
    ).toThrow(/envelopeFormat/);
  });
});
