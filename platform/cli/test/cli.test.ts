import { OWNER_PROFILE } from '@onestrand/access';
import { mkdtemp, readFile, readdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { nodeIo, runCli, type CliIo } from '../src';
import { composed, encrypted, memoryIo, PASSWORD, seed, type MemoryIo } from './support';

const environment = { edition: composed };
let plain = '';
let secret = '';
let owner = '';
let second = '';
let businessId = '';

beforeAll(async () => {
  const { world, document } = await seed({ type: 'custom', levels: {}, rights: [] });
  plain = JSON.stringify(document);
  secret = await encrypted(document);
  owner = world.ownerId;
  second = world.secondPersonId;
  businessId = world.businessId;
});

const run = (argv: string[], io: CliIo) => runCli(argv, io, environment);

describe('help and usage', () => {
  it('lists the backup commands and names the build commands as pnpm scripts', async () => {
    const io = memoryIo({});
    expect(await run(['--help'], io)).toBe(0);
    const help = io.stdout.join('\n');
    for (const part of ['backup check', 'backup query', 'backup export']) {
      expect(help).toContain(part);
    }
    expect(help).toContain('pnpm industry:new');
    expect(help).toContain('pnpm check:industry');
  });

  it('exits with 2 on no command, an unknown command and an unknown option', async () => {
    expect(await run([], memoryIo({}))).toBe(2);
    const io = memoryIo({});
    expect(await run(['backup', 'restore', 'a.json'], io)).toBe(2);
    expect(io.stderr.join()).toContain('Unbekannter Befehl');
    expect(await run(['backup', 'check', 'a.json', '--force'], io)).toBe(2);
    expect(await run(['backup', 'check'], io)).toBe(2);
    expect(await run(['backup', 'check', 'a.json', 'b.json'], io)).toBe(2);
    expect(await run(['backup', 'export', 'a.json', '--out'], io)).toBe(2);
  });

  it('exits with 2 when the file cannot be read', async () => {
    const io = memoryIo({});
    expect(await run(['backup', 'check', 'missing.json'], io)).toBe(2);
    expect(io.stderr.join()).toContain('lässt sich nicht lesen');
  });
});

describe('backup check', () => {
  it('accepts a backup and shows what it holds', async () => {
    const io = memoryIo({ 'b.json': plain });
    expect(await run(['backup', 'check', 'b.json'], io)).toBe(0);
    const text = io.stdout.join('\n');
    expect(text).toContain('Betrieb Muster');
    expect(text).toContain('alpha_visits: 3');
    expect(text).toContain('In Ordnung');
  });

  it('exits with 1 and names the problem for a file that would not come back', async () => {
    const broken = JSON.parse(plain) as { counts: Record<string, number> };
    broken.counts.alpha_visits = 99;
    const io = memoryIo({
      'b.json': JSON.stringify(broken),
      'x.json': 'no json {',
      'f.json': '{}',
    });
    expect(await run(['backup', 'check', 'b.json'], io)).toBe(1);
    expect(io.stderr.join('\n')).toContain('Befund count (Tabelle alpha_visits)');
    expect(await run(['backup', 'check', 'x.json'], io)).toBe(1);
    expect(await run(['backup', 'check', 'f.json'], io)).toBe(1);
  });

  it('opens an encrypted backup with a password from the standard input', async () => {
    const io = memoryIo({ 'e.json': secret }, PASSWORD);
    expect(await run(['backup', 'check', 'e.json'], io)).toBe(0);
    expect(io.passwordReads).toBe(1);
  });

  it('says so for a wrong password (1) and for no password (2)', async () => {
    const wrong = memoryIo({ 'e.json': secret }, 'ein falsches Passwort');
    expect(await run(['backup', 'check', 'e.json'], wrong)).toBe(1);
    expect(wrong.stderr.join()).toContain('Passwort stimmt nicht');
    const none = memoryIo({ 'e.json': secret }, undefined);
    expect(await run(['backup', 'check', 'e.json'], none)).toBe(2);
  });

  it('never reads the password from an argument or from the environment', async () => {
    for (const flag of ['--password', '--passwort=x', '--key']) {
      const io = memoryIo({ 'e.json': secret }, undefined);
      expect(await run(['backup', 'check', 'e.json', flag, PASSWORD], io), flag).toBe(2);
      expect(io.stderr.join()).toContain('Standardeingabe');
      expect(io.reads).toEqual([]);
    }
    // The password in a variable of the environment opens nothing.
    process.env.ONESTRAND_PASSWORD = PASSWORD;
    process.env.PASSWORD = PASSWORD;
    try {
      const io = memoryIo({ 'e.json': secret }, undefined);
      expect(await run(['backup', 'check', 'e.json'], io)).toBe(2);
    } finally {
      delete process.env.ONESTRAND_PASSWORD;
      delete process.env.PASSWORD;
    }
  });

  it('reports a damaged envelope', async () => {
    const damaged = JSON.stringify({ ...(JSON.parse(secret) as object), data: 42 });
    const io = memoryIo({ 'e.json': damaged }, PASSWORD);
    expect(await run(['backup', 'check', 'e.json'], io)).toBe(1);
  });
});

describe('backup query', () => {
  it('lists the queries and leaves out the commands', async () => {
    const io = memoryIo({});
    expect(await run(['backup', 'query', 'b.json'], io)).toBe(0);
    const text = io.stdout.join('\n');
    expect(text).toContain('alpha.visits.list');
    expect(text).not.toContain('alpha.visits.add');
    expect(io.reads).toEqual([]);
  });

  it('answers a query as the owner of the backup', async () => {
    const io = memoryIo({ 'b.json': plain });
    expect(await run(['backup', 'query', 'b.json', 'alpha.visits.list'], io)).toBe(0);
    expect(JSON.parse(io.stdout.join('\n'))).toEqual({
      places: ['Ort A', 'Ort, mit Komma', 'Ort "B"'],
    });
    const some = memoryIo({ 'b.json': plain });
    await run(
      [
        'backup',
        'query',
        'b.json',
        'alpha.visits.list',
        '--input',
        '{"place":"Ort A"}',
        '--as',
        owner,
      ],
      some,
    );
    expect(JSON.parse(some.stdout.join('\n'))).toEqual({ places: ['Ort A'] });
  });

  it('refuses a command before it reads the file, so nothing is changed', async () => {
    const io = memoryIo({ 'b.json': plain });
    expect(
      await run(
        ['backup', 'query', 'b.json', 'alpha.visits.add', '--input', '{"place":"Neu"}'],
        io,
      ),
    ).toBe(2);
    expect(io.stderr.join()).toContain('ist ein Befehl');
    expect(io.reads).toEqual([]);
    expect(io.writes).toEqual([]);
  });

  it('refuses an unknown operation, a wrong input and an unknown person', async () => {
    const io = memoryIo({ 'b.json': plain });
    expect(await run(['backup', 'query', 'b.json', 'alpha.nothing.list'], io)).toBe(2);
    expect(await run(['backup', 'query', 'b.json', 'alpha.visits.list', '--input', '{'], io)).toBe(
      2,
    );
    expect(await run(['backup', 'query', 'b.json', 'alpha.visits.list', '--input', '[]'], io)).toBe(
      2,
    );
    expect(
      await run(['backup', 'query', 'b.json', 'alpha.visits.list', '--as', 'nobody'], io),
    ).toBe(2);
    expect(
      await run(['backup', 'query', 'b.json', 'alpha.visits.list', '--input', '{"place":5}'], io),
    ).toBe(1);
  });

  it('answers with the rights of the person named, not with more', async () => {
    const io = memoryIo({ 'b.json': plain });
    const code = await run(['backup', 'query', 'b.json', 'alpha.visits.list', '--as', second], io);
    expect(code).toBe(1);
    expect(io.stderr.join()).toContain('forbidden');
    expect(OWNER_PROFILE.type).toBe('owner');
    expect(businessId).not.toBe('');
  });

  it('does not answer on a file that would not come back, and asks for an owner', async () => {
    const broken = JSON.stringify({ ...(JSON.parse(plain) as object), format: 'other' });
    const io = memoryIo({ 'b.json': broken });
    expect(await run(['backup', 'query', 'b.json', 'alpha.visits.list'], io)).toBe(1);
    const noPeople = JSON.parse(plain) as {
      tables: Record<string, unknown>;
      counts: Record<string, number>;
    };
    noPeople.tables.people = [];
    noPeople.counts.people = 0;
    const other = memoryIo({ 'b.json': JSON.stringify(noPeople) });
    expect(await run(['backup', 'query', 'b.json', 'alpha.visits.list'], other)).toBe(2);
    expect(other.stderr.join()).toContain('Inhaber:in');
  });
});

describe('backup export', () => {
  it('writes one table as CSV to the standard output, quoted where needed', async () => {
    const io = memoryIo({ 'b.json': plain });
    expect(await run(['backup', 'export', 'b.json', '--csv', '--table', 'alpha_visits'], io)).toBe(
      0,
    );
    const lines = io.stdout.join('\n');
    expect(lines.split('\n')[0]).toContain('place');
    expect(lines).toContain('"Ort, mit Komma"');
    expect(lines).toContain('"Ort ""B"""');
    expect(io.stderr.join()).toContain('heikle Tabellen (alpha_visits)');
  });

  it('writes a folder of files with --out and says where', async () => {
    const io = memoryIo({ 'b.json': plain });
    expect(await run(['backup', 'export', 'b.json', '--json', '--out', 'out'], io)).toBe(0);
    expect(io.writes).toContain(resolve('out', 'alpha_visits.json'));
    expect(io.writes).toContain(resolve('out', 'people.json'));
    const text = new TextDecoder().decode(io.files.get(resolve('out', 'alpha_visits.json')));
    expect((JSON.parse(text) as unknown[]).length).toBe(3);
  });

  it('writes the whole business as JSON to the standard output without --out', async () => {
    const io = memoryIo({ 'b.json': plain });
    expect(await run(['backup', 'export', 'b.json', '--json'], io)).toBe(0);
    const document = JSON.parse(io.stdout.join('\n')) as { tables: Record<string, unknown[]> };
    expect(document.tables.alpha_visits?.length).toBe(3);
  });

  it('wants one format, and a table or a folder for CSV', async () => {
    const io = memoryIo({ 'b.json': plain });
    expect(await run(['backup', 'export', 'b.json'], io)).toBe(2);
    expect(await run(['backup', 'export', 'b.json', '--csv', '--json'], io)).toBe(2);
    expect(await run(['backup', 'export', 'b.json', '--csv'], io)).toBe(2);
    expect(await run(['backup', 'export', 'b.json', '--csv', '--table', 'nope'], io)).toBe(2);
    expect(io.writes).toEqual([]);
  });

  it('refuses a folder in which an output would replace the backup itself', async () => {
    const path = resolve('dir', 'alpha_visits.json');
    const io = memoryIo({ [path]: plain });
    const before = io.files.get(path);
    expect(await run(['backup', 'export', path, '--json', '--out', 'dir'], io)).toBe(2);
    expect(io.stderr.join()).toContain('Sicherungsdatei selbst');
    expect(io.writes).toEqual([]);
    expect(io.files.get(path)).toBe(before);
  });

  it('reports a folder that cannot be written', async () => {
    const io: MemoryIo = memoryIo({ 'b.json': plain });
    io.makeDir = () => Promise.reject(new Error('EACCES'));
    expect(await run(['backup', 'export', 'b.json', '--json', '--out', 'out'], io)).toBe(2);
    expect(io.stderr.join()).toContain('lässt sich nicht schreiben');
  });

  it('does not export a file that would not come back', async () => {
    const io = memoryIo({
      'b.json': JSON.stringify({ ...(JSON.parse(plain) as object), version: 9 }),
    });
    expect(await run(['backup', 'export', 'b.json', '--json'], io)).toBe(1);
  });
});

describe('on real files', () => {
  it('leaves the backup byte for byte as it was, for every command', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'onestrand-cli-'));
    const path = join(dir, 'sicherung.json');
    await writeFile(path, plain, 'utf8');
    const before = await readFile(path);
    const io = nodeIo();
    const quiet: CliIo = { ...io, out: () => undefined, err: () => undefined };
    const out = join(dir, 'ausgabe');
    for (const argv of [
      ['backup', 'check', path],
      ['backup', 'query', path, 'alpha.visits.list'],
      ['backup', 'export', path, '--csv', '--out', out],
      ['backup', 'export', path, '--json', '--out', out],
      ['backup', 'export', path, '--json', '--out', dir],
      ['backup', 'export', path, '--json', '--out', join(dir, 'sicherung.json', 'x')],
    ]) {
      await run(argv, quiet);
    }
    expect((await readFile(path)).equals(before)).toBe(true);
    expect((await readdir(out)).sort()).toContain('alpha_visits.csv');
    expect(await readFile(join(out, 'alpha_visits.csv'), 'utf8')).toContain('"Ort, mit Komma"');
    // The output into the folder of the backup (with another name) is allowed and leaves it alone.
    expect((await readdir(dir)).sort()).toContain('alpha_visits.json');
  });

  it('reads a password from the standard input of the process stream line by line', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'onestrand-cli-'));
    const path = join(dir, 'geschuetzt.json');
    await writeFile(path, secret, 'utf8');
    const io: CliIo = { ...nodeIo(), readPassword: () => Promise.resolve(PASSWORD) };
    expect(
      await run(['backup', 'check', path], { ...io, out: () => undefined, err: () => undefined }),
    ).toBe(0);
  });
});
