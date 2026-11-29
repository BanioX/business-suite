import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { describe, expect, it } from 'vitest';
import { nodeIo } from '../src';
import { noIds, systemClock } from '../src/open-backup';

describe('nodeIo', () => {
  it('reads the first line of the standard input, without its line break', async () => {
    expect(await nodeIo(Readable.from(['geheim\r\nzweite Zeile\n'])).readPassword()).toBe('geheim');
    expect(await nodeIo(Readable.from(['ohne Ende'])).readPassword()).toBe('ohne Ende');
  });

  it('has no password when the standard input is empty', async () => {
    expect(await nodeIo(Readable.from([])).readPassword()).toBeUndefined();
  });

  it('makes folders, writes and reads files', async () => {
    const io = nodeIo(Readable.from([]));
    const dir = join(await mkdtemp(join(tmpdir(), 'onestrand-io-')), 'a', 'b');
    await io.makeDir(dir);
    await io.writeFile(join(dir, 'x.txt'), 'Grüezi');
    expect(await readFile(join(dir, 'x.txt'), 'utf8')).toBe('Grüezi');
    expect(new TextDecoder().decode(await io.readFile(join(dir, 'x.txt')))).toBe('Grüezi');
    await expect(io.readFile(join(dir, 'missing'))).rejects.toThrow();
  });
});

describe('the ports of the command line', () => {
  it('has a clock of the machine in the forms of the platform', () => {
    expect(systemClock.now()).toMatch(/^\d{4}-\d\d-\d\dT.*Z$/);
    expect(systemClock.today()).toMatch(/^\d{4}-\d\d-\d\d$/);
  });

  it('makes no ids: it runs no command', () => {
    expect(() => noIds.next()).toThrow('runs no command');
  });
});
