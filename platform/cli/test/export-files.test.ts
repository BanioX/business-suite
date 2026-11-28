import { mkdir, mkdtemp, readFile, readdir, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { beforeAll, describe, expect, it } from 'vitest';
import { nodeIo, runCli, type CliIo } from '../src';
import { queriesOnly } from '../src/run';
import { composed, memoryIo, seed } from './support';

const environment = { edition: composed };
let plain = '';
let second = '';

beforeAll(async () => {
  const { world, document } = await seed({ type: 'custom', levels: {}, rights: [] });
  plain = JSON.stringify(document);
  second = world.secondPersonId;
});

interface Run {
  code: number;
  err: string;
}

async function exportWith(argv: string[]): Promise<Run> {
  const lines: string[] = [];
  const io: CliIo = {
    ...nodeIo(Readable.from([])),
    out: () => undefined,
    err: (t) => lines.push(t),
  };
  const code = await runCli(argv, io, environment);
  return { code, err: lines.join('\n') };
}

async function folder(): Promise<string> {
  return mkdtemp(join(tmpdir(), 'onestrand-clobber-'));
}

describe('an export never replaces a file, a link included (real files)', () => {
  it('refuses a link in --out that is named like an output and points at the backup', async () => {
    const dir = await folder();
    const backup = join(dir, 'sicherung.json');
    await writeFile(backup, plain);
    await mkdir(join(dir, 'out'));
    await symlink(backup, join(dir, 'out', 'people.json'));
    const result = await exportWith([
      'backup',
      'export',
      backup,
      '--json',
      '--out',
      join(dir, 'out'),
    ]);
    expect(result.code).toBe(2);
    expect(result.err).toContain('gibt es schon');
    expect(await readFile(backup, 'utf8')).toBe(plain);
    expect(await readdir(join(dir, 'out'))).toEqual(['people.json']);
  });

  it('refuses --out that is a link to the folder of a backup named like an output', async () => {
    const dir = await folder();
    await mkdir(join(dir, 'real'));
    const backup = join(dir, 'real', 'people.json');
    await writeFile(backup, plain);
    await symlink(join(dir, 'real'), join(dir, 'link'));
    const result = await exportWith([
      'backup',
      'export',
      backup,
      '--json',
      '--out',
      join(dir, 'link'),
    ]);
    expect(result.code).toBe(2);
    expect(result.err).toContain('Sicherungsdatei selbst');
    expect(await readFile(backup, 'utf8')).toBe(plain);
    expect(await readdir(join(dir, 'real'))).toEqual(['people.json']);
  });

  it('refuses a backup named through a link when an output has the real name', async () => {
    const dir = await folder();
    const backup = join(dir, 'people.json');
    await writeFile(backup, plain);
    await symlink(backup, join(dir, 'via.json'));
    const result = await exportWith([
      'backup',
      'export',
      join(dir, 'via.json'),
      '--json',
      '--out',
      dir,
    ]);
    expect(result.code).toBe(2);
    expect(result.err).toContain('Sicherungsdatei selbst');
    expect(await readFile(backup, 'utf8')).toBe(plain);
  });

  it('refuses a file that is there in --out and writes nothing else', async () => {
    const dir = await folder();
    const backup = join(dir, 'sicherung.json');
    await writeFile(backup, plain);
    await mkdir(join(dir, 'out'));
    await writeFile(join(dir, 'out', 'people.json'), 'MEINE DATEI');
    const result = await exportWith([
      'backup',
      'export',
      backup,
      '--json',
      '--out',
      join(dir, 'out'),
    ]);
    expect(result.code).toBe(2);
    expect(result.err).toContain('gibt es schon');
    expect(await readFile(join(dir, 'out', 'people.json'), 'utf8')).toBe('MEINE DATEI');
    expect(await readdir(join(dir, 'out'))).toEqual(['people.json']);
    expect(await readFile(backup, 'utf8')).toBe(plain);
  });

  it('refuses a link that points nowhere', async () => {
    const dir = await folder();
    const backup = join(dir, 'sicherung.json');
    await writeFile(backup, plain);
    await mkdir(join(dir, 'out'));
    await symlink(join(dir, 'nirgends.txt'), join(dir, 'out', 'people.json'));
    const result = await exportWith([
      'backup',
      'export',
      backup,
      '--json',
      '--out',
      join(dir, 'out'),
    ]);
    expect(result.code).toBe(2);
    await expect(readFile(join(dir, 'nirgends.txt'))).rejects.toThrow();
  });

  it('writes only the table named with --table into --out', async () => {
    const dir = await folder();
    const backup = join(dir, 'sicherung.json');
    await writeFile(backup, plain);
    const result = await exportWith([
      'backup',
      'export',
      backup,
      '--json',
      '--table',
      'people',
      '--out',
      join(dir, 'out'),
    ]);
    expect(result.code).toBe(0);
    expect(await readdir(join(dir, 'out'))).toEqual(['people.json']);
  });

  it('the port itself creates and never replaces', async () => {
    const dir = await folder();
    const io = nodeIo(Readable.from([]));
    await io.writeFile(join(dir, 'a.txt'), 'eins');
    await expect(io.writeFile(join(dir, 'a.txt'), 'zwei')).rejects.toMatchObject({
      code: 'EEXIST',
    });
    expect(await readFile(join(dir, 'a.txt'), 'utf8')).toBe('eins');
  });
});

describe('the guards that must not stay green when broken', () => {
  it('lets only queries through the transport of the client', async () => {
    const sent: string[] = [];
    const transport = queriesOnly({
      send: (request) => {
        sent.push(request.operation);
        return Promise.resolve({});
      },
    });
    await expect(
      transport.send({ operation: 'alpha.visits.add', kind: 'command', input: {} }),
    ).rejects.toMatchObject({ code: 'forbidden' });
    await transport.send({ operation: 'alpha.visits.list', kind: 'query', input: {} });
    expect(sent).toEqual(['alpha.visits.list']);
  });

  it('refuses a deactivated person named with --as', async () => {
    const document = JSON.parse(plain) as { tables: { people: { id: string; active: boolean }[] } };
    for (const person of document.tables.people) {
      if (person.id === second) {
        person.active = false;
      }
    }
    const io = memoryIo({ 'b.json': JSON.stringify(document) });
    expect(
      await runCli(
        ['backup', 'query', 'b.json', 'alpha.visits.list', '--as', second],
        io,
        environment,
      ),
    ).toBe(2);
    expect(io.stderr.join()).toContain('keine aktive Person');
  });
});

describe('the password', () => {
  it('prompts on the error output when a person types, and not when it is piped', async () => {
    const { document } = await seed({ type: 'custom', levels: {}, rights: [] });
    const { encrypted } = await import('./support');
    const secret = await encrypted(document);
    const typed = memoryIo({ 'e.json': secret }, 'ein langes Passwort', true);
    expect(await runCli(['backup', 'check', 'e.json'], typed, environment)).toBe(0);
    expect(typed.stderr[0]).toContain('Passwort der Sicherung');
    const piped = memoryIo({ 'e.json': secret }, 'ein langes Passwort', false);
    expect(await runCli(['backup', 'check', 'e.json'], piped, environment)).toBe(0);
    expect(piped.stderr).toEqual([]);
  });

  it('never repeats an unexpected argument, which may be a password', async () => {
    for (const argv of [
      ['backup', 'check', 'b.json', 'GeheimesPasswort'],
      ['backup', 'query', 'b.json', 'alpha.visits.list', 'GeheimesPasswort'],
    ]) {
      const io = memoryIo({ 'b.json': plain });
      expect(await runCli(argv, io, environment)).toBe(2);
      expect(io.stderr.join()).toContain('Unerwartetes Argument an Stelle');
      expect(io.stderr.join()).not.toContain('Geheimes');
    }
  });
});
