import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { REPO_ROOT } from '../src/repo-files.ts';

/**
 * The list behind the page «Lizenzen von Drittanbietern» is as complete as the lockfile says
 * (W0-03, stage 3b1): `node tools/licences-list.mjs --check` exits 0 only if every shipped package
 * has its entry and every licence is permissive. A new dependency without `node tools/licences-list.mjs`
 * turns this red.
 */
describe('the list of third-party licences (platform/shell/src/settings/licences.generated.json)', () => {
  it('is up to date with what pnpm resolves for the shipped code', () => {
    const result = spawnSync(
      process.execPath,
      [join(REPO_ROOT, 'tools', 'licences-list.mjs'), '--check'],
      { cwd: REPO_ROOT, encoding: 'utf8' },
    );
    expect(`${result.stdout}${result.stderr}`.trim()).toBe('');
    expect(result.status).toBe(0);
  }, 120_000);
});
