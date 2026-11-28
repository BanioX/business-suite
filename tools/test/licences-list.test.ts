import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';

interface Entry {
  name: string;
  version: string;
  licence: string;
}

/** What tools/licences-list.mjs exports. */
interface Tool {
  LIST_PATH: string;
  entriesOf: (
    list: Record<string, { name: string; versions?: string[]; license?: string }[]>,
  ) => Entry[];
  lockfilePackages: (lockfile: string) => Set<string>;
  listProblems: (entries: Entry[], keys: Set<string>) => string[];
  missingFromList: (entries: Entry[], shipped: Entry[]) => string[];
  resolvedList: () => Entry[];
  isLeftOut: (name: string) => boolean;
}

const SCRIPT = fileURLToPath(new URL('../licences-list.mjs', import.meta.url));
const ROOT = fileURLToPath(new URL('../../', import.meta.url));

function isTool(loaded: unknown): loaded is Tool {
  return (
    typeof loaded === 'object' &&
    loaded !== null &&
    [
      'entriesOf',
      'lockfilePackages',
      'listProblems',
      'missingFromList',
      'resolvedList',
      'isLeftOut',
    ].every((name) => typeof Reflect.get(loaded, name) === 'function')
  );
}

async function load(): Promise<Tool> {
  const loaded: unknown = await import(/* @vite-ignore */ pathToFileURL(SCRIPT).href);
  if (!isTool(loaded)) {
    throw new Error(
      'tools/licences-list.mjs must export entriesOf, lockfilePackages, listProblems, missingFromList, resolvedList, isLeftOut',
    );
  }
  return loaded;
}

const tool = await load();

describe('the list of third-party licences', () => {
  it('matches the lockfile: every entry is a package of it in that version, all permissive', () => {
    const entries = JSON.parse(readFileSync(`${ROOT}${tool.LIST_PATH}`, 'utf8')) as Entry[];
    const keys = tool.lockfilePackages(readFileSync(`${ROOT}pnpm-lock.yaml`, 'utf8'));
    expect(entries.length).toBeGreaterThan(0);
    expect(tool.listProblems(entries, keys)).toEqual([]);
  });

  it('is complete: every package pnpm ships now has an entry in that version', () => {
    const entries = JSON.parse(readFileSync(`${ROOT}${tool.LIST_PATH}`, 'utf8')) as Entry[];
    expect(tool.missingFromList(entries, tool.resolvedList())).toEqual([]);
  }, 60_000);

  it('names a shipped package that the list lacks, in that version', () => {
    const listed: Entry[] = [{ name: 'a', version: '1.0.0', licence: 'MIT' }];
    expect(
      tool.missingFromList(listed, [
        { name: 'a', version: '1.0.0', licence: 'MIT' },
        { name: 'a', version: '2.0.0', licence: 'MIT' },
        { name: 'b', version: '1.0.0', licence: 'MIT' },
      ]),
    ).toEqual([
      'a@2.0.0 is shipped but missing from the list',
      'b@1.0.0 is shipped but missing from the list',
    ]);
  });

  it('leaves out type declarations and native build packages', () => {
    expect(tool.isLeftOut('@types/react')).toBe(true);
    expect(tool.isLeftOut('@napi-rs/canvas-linux-x64-gnu')).toBe(true);
    expect(tool.isLeftOut('react')).toBe(false);
    expect(
      tool
        .entriesOf({
          MIT: [
            { name: '@types/x', versions: ['1.0.0'] },
            { name: '@napi-rs/canvas', versions: ['1.0.0'] },
            { name: 'real', versions: ['1.0.0'] },
          ],
        })
        .map((entry) => entry.name),
    ).toEqual(['real']);
  });

  it('finds a package that is not in the lockfile, a licence that is not permissive and a double entry', () => {
    const keys = new Set(['a@1.0.0', 'b@1.0.0']);
    expect(
      tool.listProblems(
        [
          { name: 'a', version: '1.0.0', licence: 'MIT' },
          { name: 'a', version: '1.0.0', licence: 'MIT' },
          { name: 'b', version: '1.0.0', licence: 'GPL-3.0-only' },
          { name: 'c', version: '2.0.0', licence: 'MIT' },
        ],
        keys,
      ),
    ).toEqual([
      'a@1.0.0 is listed twice',
      'b@1.0.0 has the licence GPL-3.0-only, which is not permissive',
      'c@2.0.0 is not in the lockfile',
    ]);
  });

  it('reads the packages section of a lockfile, scoped names included', () => {
    const lock = [
      'importers:',
      '  .:',
      '    dependencies:',
      "      '@scope/x':",
      '        version: 1.0.0',
      '',
      'packages:',
      '',
      "  '@scope/x@1.2.3':",
      '    resolution: {integrity: x}',
      '',
      '  plain@4.5.6:',
      '    resolution: {integrity: y}',
      '',
      '  react-dom@19.0.0(react@19.0.0):',
      '    resolution: {integrity: z}',
      '',
      'snapshots:',
      '',
      '  other@7.0.0:',
      '    dependencies: {}',
    ].join('\n');
    expect([...tool.lockfilePackages(lock)].sort()).toEqual([
      '@scope/x@1.2.3',
      'plain@4.5.6',
      'react-dom@19.0.0',
    ]);
  });

  it('turns the answer of pnpm into entries by name and version', () => {
    expect(
      tool.entriesOf({
        MIT: [{ name: 'b', versions: ['2.0.0', '1.0.0'], license: 'MIT' }],
        ISC: [{ name: 'a', versions: ['3.0.0'] }],
      }),
    ).toEqual([
      { name: 'a', version: '3.0.0', licence: 'ISC' },
      { name: 'b', version: '1.0.0', licence: 'MIT' },
      { name: 'b', version: '2.0.0', licence: 'MIT' },
    ]);
  });
});
