#!/usr/bin/env node
// Starts the command line of an edition: `onestrand --edition <bundle.mjs> backup check <datei>`.
// The bundle is built by the edition; it exports `run(argv: string[]): Promise<number>`, which is
// `runCli(argv, nodeIo(), { edition })`. This file holds no edition and reads no network.
const argv = process.argv.slice(2);
const flag = argv.indexOf('--edition');
const bundle = flag === -1 ? undefined : argv[flag + 1];
if (bundle === undefined) {
  // A line for developers who wire the bundle, in English; every text for a person is in
  // src/messages.ts.
  process.stderr.write('Usage: onestrand --edition <bundle.mjs> <command> [arguments]\n');
  process.exit(2);
}
argv.splice(flag, 2);
const { pathToFileURL } = await import('node:url');
const { resolve } = await import('node:path');
const { run } = await import(pathToFileURL(resolve(bundle)).href);
process.exitCode = await run(argv);
