import { CommandError, type Operation } from '@onestrand/contract';
import { createInvoker, inProcessTransport, type Transport } from '@onestrand/client';
import type { Id } from '@onestrand/core';
import type { CheckedBackup } from '@onestrand/storage';
import type { Business } from '@onestrand/business';
import type { AnyTableRegistry } from '@onestrand/storage';
import { basename, resolve } from 'node:path';
import { parseArgs, UsageError, type OptionSpec } from './args';
import { toCsv } from './csv';
import type { CliIo } from './io';
import { say } from './messages';
import {
  emptyStorage,
  openBackup,
  startFor,
  type CliEnvironment,
  type OpenedBackup,
} from './open-backup';

/** Exit codes: 0 all right, 1 something was found, 2 the command line could not start. */
export const EXIT = { ok: 0, found: 1, usage: 2 } as const;

const CHECK: OptionSpec = { command: 'backup check', withValue: [], without: [] };
const QUERY: OptionSpec = {
  command: 'backup query',
  withValue: ['--input', '--as'],
  without: ['--list'],
};
const EXPORT: OptionSpec = {
  command: 'backup export',
  withValue: ['--table', '--out'],
  without: ['--csv', '--json'],
};

type Checked = CheckedBackup<AnyTableRegistry, Business>;

function fileOf(words: readonly string[], command: string): string {
  const [file, ...rest] = words;
  if (file === undefined) {
    throw new UsageError('missingFile', { command });
  }
  if (rest.length > 0 && command !== 'query') {
    throw new UsageError('unexpectedArgument', { position: 4 });
  }
  return file;
}

/** Opens the file and says why not if it cannot be read as a backup at all. */
async function readBackup(
  environment: CliEnvironment,
  io: CliIo,
  path: string,
): Promise<OpenedBackup | number> {
  const opened = await openBackup(environment, io, path);
  if (!opened.ok) {
    io.err(opened.message);
    return opened.exit;
  }
  return opened;
}

function describeProblems(opened: OpenedBackup): string[] {
  return opened.check.preview.problems.map((problem) => {
    const parts = [
      problem.table === undefined ? '' : `Tabelle ${problem.table}`,
      problem.id === undefined ? '' : `Zeile ${problem.id}`,
      problem.field === undefined ? '' : `Feld ${problem.field}`,
      problem.version === undefined ? '' : `Version ${problem.version}`,
    ].filter((part) => part !== '');
    return say('problemLine', {
      kind: problem.kind,
      where: parts.length === 0 ? '' : ` (${parts.join(', ')})`,
    });
  });
}

async function backupCheck(
  environment: CliEnvironment,
  io: CliIo,
  argv: readonly string[],
): Promise<number> {
  const args = parseArgs(argv, CHECK);
  const opened = await readBackup(environment, io, fileOf(args.words, 'check'));
  if (typeof opened === 'number') {
    return opened;
  }
  const { preview } = opened.check;
  const edition = environment.edition.edition;
  if (preview.businessName !== undefined) {
    io.out(say('previewBusiness', { name: preview.businessName, id: preview.businessId ?? '' }));
  }
  io.out(say('previewFormat', { format: edition.backupFormat, version: preview.version ?? '?' }));
  if (preview.exportedAt !== undefined) {
    io.out(say('previewWritten', { at: preview.exportedAt }));
  }
  const counts = Object.entries(preview.counts);
  io.out(say('previewRows', { rows: preview.rows, tables: counts.length, files: preview.files }));
  for (const [table, count] of counts) {
    io.out(say('previewTableCount', { table, count }));
  }
  for (const line of describeProblems(opened)) {
    io.err(line);
  }
  if (preview.importable) {
    io.out(say('checkOk'));
    return EXIT.ok;
  }
  io.err(say('checkFailed'));
  return EXIT.found;
}

/**
 * The only transport the command line gives the client: queries pass, everything else is
 * refused. The contract says which operations are queries; this says it a second time, where the
 * operation would run.
 */
export function queriesOnly(inner: Transport): Transport {
  return {
    send: (request) => {
      if (request.kind !== 'query') {
        return Promise.reject(
          new CommandError('forbidden', say('commandRefused', { name: request.operation })),
        );
      }
      return inner.send(request);
    },
  };
}

function operationsOf(environment: CliEnvironment): readonly Operation[] {
  return Object.values(environment.edition.contract);
}

/** The person the query runs as: the one named, else the first active owner of the backup. */
function actorOf(backup: Checked, named: string | undefined): Id | undefined {
  const people = (backup.tables as Record<string, readonly unknown[] | undefined>).people ?? [];
  const active = people.filter(
    (row): row is { id: Id; profile?: { type?: unknown } } =>
      typeof row === 'object' &&
      row !== null &&
      'id' in row &&
      (row as { active?: unknown }).active === true &&
      ((row as { deletedAt?: unknown }).deletedAt ?? null) === null,
  );
  if (named !== undefined) {
    return active.find((person) => person.id === named)?.id;
  }
  return active.find((person) => person.profile?.type === 'owner')?.id;
}

async function backupQuery(
  environment: CliEnvironment,
  io: CliIo,
  argv: readonly string[],
): Promise<number> {
  const args = parseArgs(argv, QUERY);
  const [file, name, ...rest] = args.words;
  if (file === undefined) {
    throw new UsageError('missingFile', { command: 'query' });
  }
  if (rest.length > 0) {
    throw new UsageError('unexpectedArgument', { position: 5 });
  }
  // Refused before the file is read: a command is no question for this tool.
  const operation = name === undefined ? undefined : environment.edition.contract[name];
  if (name !== undefined) {
    if (operation === undefined) {
      throw new UsageError('unknownOperation', { name });
    }
    if (operation.kind !== 'query') {
      throw new UsageError('commandRefused', { name });
    }
  }
  if (name === undefined || args.flags.has('--list')) {
    io.out(say('queryList'));
    for (const each of operationsOf(environment).filter((one) => one.kind === 'query')) {
      io.out(`  ${each.name}`);
    }
    return EXIT.ok;
  }
  let input: unknown = {};
  const rawInput = args.values.get('--input');
  if (rawInput !== undefined) {
    try {
      input = JSON.parse(rawInput) as unknown;
    } catch {
      throw new UsageError('inputNotJson');
    }
    if (typeof input !== 'object' || input === null || Array.isArray(input)) {
      throw new UsageError('inputNotObject');
    }
  }
  const opened = await readBackup(environment, io, file);
  if (typeof opened === 'number') {
    return opened;
  }
  const { backup } = opened.check;
  if (backup === undefined) {
    for (const line of describeProblems(opened)) {
      io.err(line);
    }
    io.err(say('checkFailed'));
    return EXIT.found;
  }
  const named = args.values.get('--as');
  const actor = actorOf(backup, named);
  if (actor === undefined) {
    io.err(named === undefined ? say('noOwner') : say('unknownPerson', { id: named }));
    return EXIT.usage;
  }
  const storage = emptyStorage(environment.edition);
  await opened.kit.restoreBackup(storage, backup);
  const running = startFor(environment.edition, storage, actor);
  const invoke = createInvoker(
    environment.edition.contract,
    queriesOnly(inProcessTransport(running.useCases)),
    { businessId: backup.business.id },
  );
  try {
    io.out(JSON.stringify(await invoke(name, input), null, 2));
    return EXIT.ok;
  } catch (error) {
    if (error instanceof CommandError) {
      io.err(say('queryFailed', { name, code: error.code, message: error.message }));
      return EXIT.found;
    }
    throw error;
  }
}

async function backupExport(
  environment: CliEnvironment,
  io: CliIo,
  argv: readonly string[],
): Promise<number> {
  const args = parseArgs(argv, EXPORT);
  const csv = args.flags.has('--csv');
  const json = args.flags.has('--json');
  if (csv === json) {
    throw new UsageError(csv ? 'exportBothFormats' : 'exportNeedsFormat');
  }
  const file = fileOf(args.words, 'export');
  const only = args.values.get('--table');
  const out = args.values.get('--out');
  if (csv && only === undefined && out === undefined) {
    throw new UsageError('exportCsvNeedsTarget');
  }
  const opened = await readBackup(environment, io, file);
  if (typeof opened === 'number') {
    return opened;
  }
  const { backup } = opened.check;
  if (backup === undefined) {
    for (const line of describeProblems(opened)) {
      io.err(line);
    }
    io.err(say('checkFailed'));
    return EXIT.found;
  }
  const tables = new Map(
    Object.entries(backup.tables as Record<string, readonly Record<string, unknown>[] | undefined>)
      .filter(([name]) => only === undefined || name === only)
      .map(([name, rows]) => [name, rows ?? []] as const),
  );
  if (only !== undefined && !tables.has(only)) {
    const names = Object.keys(backup.tables).join(', ');
    throw new UsageError('unknownTable', { name: only, names });
  }
  const sensitive = environment.edition.tables.tables
    .filter((table) => table.sensitivity === 'sensitive' && tables.has(table.name))
    .map((table) => table.name);
  const extension = csv ? 'csv' : 'json';
  const render = (rows: readonly Record<string, unknown>[]): string =>
    csv ? toCsv(rows) : `${JSON.stringify(rows, null, 2)}\n`;
  if (out === undefined) {
    // Standard output: one table (`--table`), or the whole business as JSON.
    if (only !== undefined) {
      io.out(render(tables.get(only) ?? []).trimEnd());
    } else {
      io.out(
        JSON.stringify(
          {
            business: backup.business,
            exportedAt: backup.exportedAt,
            tables: Object.fromEntries(tables),
          },
          null,
          2,
        ),
      );
    }
  } else {
    const folder = resolve(out);
    const targets = [...tables].map(([name, rows]) => ({
      path: resolve(folder, `${name}.${extension}`),
      text: render(rows),
    }));
    // Never into the file that is read: check every target before the first one is written.
    const source = resolve(file);
    const clash = targets.find((target) => target.path === source);
    if (clash !== undefined) {
      throw new UsageError('exportWouldOverwrite', { path: clash.path });
    }
    try {
      await io.makeDir(folder);
      // The same file under another name: a link in the folder, or a folder that is a link.
      const realSource = await io.realPath(source);
      const realFolder = await io.realPath(folder);
      for (const target of targets) {
        if (resolve(realFolder, basename(target.path)) === realSource) {
          throw new UsageError('exportWouldOverwrite', { path: target.path });
        }
        if (await io.exists(target.path)) {
          throw new UsageError('outputExists', { path: target.path });
        }
      }
      for (const target of targets) {
        await io.writeFile(target.path, target.text);
        io.out(say('exported', { path: target.path }));
      }
    } catch (error) {
      if (error instanceof UsageError) {
        throw error;
      }
      if ((error as { code?: unknown }).code === 'EEXIST') {
        throw new UsageError('outputExists', { path: folder });
      }
      io.err(
        say('cannotWrite', {
          path: folder,
          reason: error instanceof Error ? error.message : String(error),
        }),
      );
      return EXIT.usage;
    }
  }
  if (sensitive.length > 0) {
    io.err(say('sensitiveNote', { names: sensitive.join(', ') }));
  }
  return EXIT.ok;
}

/**
 * Runs the command line: `argv` without the program name, the port for the outside world and the
 * edition whose backup is read. Returns the exit code; prints through the port, never throws for
 * something the person typed.
 */
export async function runCli(
  argv: readonly string[],
  io: CliIo,
  environment: CliEnvironment,
): Promise<number> {
  try {
    const [first, second, ...rest] = argv;
    if (first === undefined || first === '--help' || first === '-h' || first === 'help') {
      io.out(say('help'));
      return first === undefined ? EXIT.usage : EXIT.ok;
    }
    if (first === 'backup' && second === 'check') {
      return await backupCheck(environment, io, rest);
    }
    if (first === 'backup' && second === 'query') {
      return await backupQuery(environment, io, rest);
    }
    if (first === 'backup' && second === 'export') {
      return await backupExport(environment, io, rest);
    }
    throw new UsageError('unknownCommand', {
      name: [first, second].filter((part) => part !== undefined).join(' '),
    });
  } catch (error) {
    if (error instanceof UsageError) {
      io.err(error.message);
      return EXIT.usage;
    }
    throw error;
  }
}
