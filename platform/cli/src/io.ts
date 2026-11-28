/**
 * What the command line touches of the outside world, as a port: files, the standard input, the
 * two output streams. The real one is `nodeIo()`; a test gives an in-memory one. No network, no
 * environment variable, no argument: the password has its own way in, `readPassword`.
 */
export interface CliIo {
  /** The whole file, as it lies on disk. */
  readFile: (path: string) => Promise<Uint8Array>;
  /**
   * Creates a new file and writes it. It never replaces: a path that exists (a file, a folder, a
   * link, even one that points nowhere) rejects with an error whose `code` is `EEXIST`.
   */
  writeFile: (path: string, text: string) => Promise<void>;
  /** Whether anything lies at the path, a link counted for itself and not for its target. */
  exists: (path: string) => Promise<boolean>;
  /** The path with every link resolved; rejects if there is nothing at the path. */
  realPath: (path: string) => Promise<string>;
  /** Makes the folder, and the folders above it, if they are missing. */
  makeDir: (path: string) => Promise<void>;
  /** True when a person types at the standard input (a terminal), so a prompt makes sense. */
  interactive: boolean;
  /** The first line of the standard input (without the line break), or `undefined` if there is none. */
  readPassword: () => Promise<string | undefined>;
  out: (text: string) => void;
  err: (text: string) => void;
}
