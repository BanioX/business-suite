import { lstat, mkdir, readFile, realpath, writeFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import type { Readable } from 'node:stream';
import type { CliIo } from './io';

/** The port on Node: real files, the standard input (a stream, the process's by default), the real streams. */
export function nodeIo(stdin: Readable = process.stdin): CliIo {
  return {
    readFile: async (path) => new Uint8Array(await readFile(path)),
    // `wx`: create only. An existing path, a link included, is never followed and never replaced.
    writeFile: (path, text) => writeFile(path, text, { encoding: 'utf8', flag: 'wx' }),
    exists: async (path) => {
      try {
        await lstat(path);
        return true;
      } catch {
        return false;
      }
    },
    realPath: (path) => realpath(path),
    makeDir: async (path) => {
      await mkdir(path, { recursive: true });
    },
    interactive: (stdin as { isTTY?: boolean }).isTTY === true,
    readPassword: async () => {
      const lines = createInterface({ input: stdin });
      try {
        for await (const line of lines) {
          return line.replace(/\r$/, '');
        }
        return undefined;
      } finally {
        lines.close();
      }
    },
    out: (text) => {
      process.stdout.write(`${text}\n`);
    },
    err: (text) => {
      process.stderr.write(`${text}\n`);
    },
  };
}
