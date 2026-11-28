// The list of third-party packages with their licence for the page «Lizenzen von Drittanbietern»
// (W0-03, stage 3b). Generated from what pnpm resolved from the lockfile (`pnpm licenses list
// --prod`), written as data the page reads, and checked against the lockfile by a test: every
// entry is a package of the lockfile in that version, and every licence is permissive.
//
//   node tools/licences-list.mjs           write platform/shell/src/settings/licences.generated.json
//   node tools/licences-list.mjs --check   exit 1 if the file differs from what pnpm resolves now
//
// The judgement is pure and exported (tools/test/licences-list.test.ts).
import { spawnSync } from 'node:child_process';
import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseLicenceList, permissive } from './check-licenses.mjs';

export const LIST_PATH = 'platform/shell/src/settings/licences.generated.json';

/**
 * Left out of the list: type declarations (`@types/*`, nothing of them reaches a device) and
 * native build packages (`@napi-rs/*`, tools that run on the workshop machine, not in the app).
 */
export const LEFT_OUT = [/^@types\//, /^@napi-rs\//];

/** @param {string} name */
export const isLeftOut = (name) => LEFT_OUT.some((pattern) => pattern.test(name));

/**
 * The entries of the page from the answer of `pnpm licenses list --prod --json`: one entry per
 * package and version, by name, then version.
 *
 * @param {Record<string, { name: string, versions?: string[], license?: string }[]>} list
 * @returns {{ name: string, version: string, licence: string }[]}
 */
export function entriesOf(list) {
  const entries = [];
  for (const [licence, packages] of Object.entries(list)) {
    for (const item of packages) {
      if (isLeftOut(item.name)) {
        continue;
      }
      for (const version of item.versions ?? []) {
        entries.push({ name: item.name, version, licence: item.license ?? licence });
      }
    }
  }
  return entries.sort(
    (a, b) => a.name.localeCompare(b.name, 'en') || a.version.localeCompare(b.version, 'en'),
  );
}

/**
 * The `name@version` of every package in the `packages:` section of a pnpm lockfile (version 9).
 *
 * @param {string} lockfile
 * @returns {Set<string>}
 */
export function lockfilePackages(lockfile) {
  const keys = new Set();
  let inside = false;
  for (const line of lockfile.split('\n')) {
    if (/^\S/.test(line)) {
      inside = line.startsWith('packages:');
      continue;
    }
    const match = inside ? /^ {2}'?((?:@[^/\s]+\/)?[^@\s']+@[^\s':(]+)/.exec(line) : null;
    if (match !== null && match[1] !== undefined) {
      keys.add(match[1]);
    }
  }
  return keys;
}

/**
 * What is wrong with a list: a package the lockfile does not hold in that version, a licence that
 * is not permissive, an entry twice. Empty when the list is as it should be.
 *
 * @param {{ name: string, version: string, licence: string }[]} entries
 * @param {Set<string>} lockfileKeys
 * @returns {string[]}
 */
export function listProblems(entries, lockfileKeys) {
  const problems = [];
  const seen = new Set();
  for (const { name, version, licence } of entries) {
    const key = `${name}@${version}`;
    if (seen.has(key)) {
      problems.push(`${key} is listed twice`);
    }
    seen.add(key);
    if (!lockfileKeys.has(key)) {
      problems.push(`${key} is not in the lockfile`);
    }
    if (!permissive(licence)) {
      problems.push(`${key} has the licence ${licence}, which is not permissive`);
    }
  }
  return problems;
}

/**
 * What is missing from the list: a shipped package (as pnpm resolves it now) that has no entry
 * in that version. Empty when the list is complete.
 *
 * @param {{ name: string, version: string }[]} entries
 * @param {{ name: string, version: string }[]} shipped
 * @returns {string[]}
 */
export function missingFromList(entries, shipped) {
  const listed = new Set(entries.map(({ name, version }) => `${name}@${version}`));
  return shipped
    .map(({ name, version }) => `${name}@${version}`)
    .filter((key) => !listed.has(key))
    .map((key) => `${key} is shipped but missing from the list`);
}

const root = fileURLToPath(new URL('..', import.meta.url));

/** The packages pnpm resolves for the shipped code now, without those left out. */
export function resolvedList() {
  const pnpm = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm';
  const result = spawnSync(pnpm, ['licenses', 'list', '--json', '--prod'], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
  });
  if (result.status !== 0) {
    throw new Error(`pnpm licenses list failed: ${result.stdout}${result.stderr}`.trim());
  }
  return entriesOf(parseLicenceList(result.stdout));
}

function main(argv) {
  const entries = resolvedList();
  const problems = listProblems(
    entries,
    lockfilePackages(readFileSync(`${root}pnpm-lock.yaml`, 'utf8')),
  );
  if (problems.length > 0) {
    console.error(problems.join('\n'));
    return 1;
  }
  const text = `${JSON.stringify(entries, null, 2)}\n`;
  if (argv.includes('--check')) {
    const same = readFileSync(`${root}${LIST_PATH}`, 'utf8') === text;
    if (!same) {
      console.error(`${LIST_PATH} is out of date: run node tools/licences-list.mjs`);
    }
    return same ? 0 : 1;
  }
  writeFileSync(`${root}${LIST_PATH}`, text);
  process.stdout.write(`${LIST_PATH}: ${String(entries.length)} packages\n`);
  return 0;
}

const runsAsScript = (() => {
  try {
    return realpathSync(process.argv[1] ?? '') === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
})();
if (runsAsScript) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 2;
  }
}
