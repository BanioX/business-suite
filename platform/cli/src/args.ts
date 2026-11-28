import { say, type CliMessageKey } from './messages';

/** What the person typed, sorted: words without a dash, options with and without a value. */
export interface ParsedArgs {
  words: string[];
  flags: ReadonlySet<string>;
  values: ReadonlyMap<string, string>;
}

/** A line that cannot be used: `message` is the text for the person (exit 2). */
export class UsageError extends Error {
  constructor(key: CliMessageKey, values: Readonly<Record<string, string | number>> = {}) {
    super(say(key, values));
    this.name = 'UsageError';
  }
}

/** Options that mean a password in an argument: refused, whatever follows. */
const PASSWORD_OPTIONS = /^--?(password|passwort|pass|pw|key|secret)(=.*)?$/i;

/** What each command takes: options with a value and options without one. */
export interface OptionSpec {
  command: string;
  withValue: readonly string[];
  without: readonly string[];
}

/**
 * Sorts the arguments after the command. An unknown option, an option without its value and every
 * option that would carry a password are `UsageError`s; `--name=value` and `--name value` are the
 * same.
 */
export function parseArgs(argv: readonly string[], spec: OptionSpec): ParsedArgs {
  const words: string[] = [];
  const flags = new Set<string>();
  const values = new Map<string, string>();
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index] ?? '';
    if (!argument.startsWith('-') || argument === '-') {
      words.push(argument);
      continue;
    }
    if (PASSWORD_OPTIONS.test(argument)) {
      throw new UsageError('passwordNotAsArgument');
    }
    const equals = argument.indexOf('=');
    const name = equals === -1 ? argument : argument.slice(0, equals);
    if (spec.without.includes(name) && equals === -1) {
      flags.add(name);
    } else if (spec.withValue.includes(name)) {
      const value = equals === -1 ? argv[index + 1] : argument.slice(equals + 1);
      if (value === undefined || (equals === -1 && value.startsWith('--'))) {
        throw new UsageError('optionNeedsValue', { name });
      }
      if (equals === -1) {
        index += 1;
      }
      values.set(name, value);
    } else {
      throw new UsageError('unknownOption', { name, command: spec.command });
    }
  }
  return { words, flags, values };
}
