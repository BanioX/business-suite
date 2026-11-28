/**
 * What the command line touches of the outside world, as a port: files, the standard input, the
 * two output streams. The real one is `nodeIo()`; a test gives an in-memory one. No network, no
 * environment variable, no argument: the password has its own way in, `readPassword`.
 */
export interface CliIo {
  /** The whole file, as it lies on disk. */
  readFile: (path: string) => Promise<Uint8Array>;
  /** Writes a new file or replaces one. The CLI never calls it with the path of the file it reads. */
  writeFile: (path: string, text: string) => Promise<void>;
  /** Makes the folder, and the folders above it, if they are missing. */
  makeDir: (path: string) => Promise<void>;
  /** The first line of the standard input (without the line break), or `undefined` if there is none. */
  readPassword: () => Promise<string | undefined>;
  out: (text: string) => void;
  err: (text: string) => void;
}
