import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import type { JsonSchema } from '@onestrand/contract';
import { createToolbox, describeCodeInterface, typeText } from '../src';
import { EXPLICIT, contract, custom, exposure, owner } from './fixtures';

const toolbox = createToolbox({ contract, exposure, explicitConfirmation: EXPLICIT });
const HERE = dirname(fileURLToPath(import.meta.url));
const PACKAGE = join(HERE, '..');
const VIRTUAL = join(HERE, 'virtual-code-interface.ts');

/**
 * Type-checks the text against the real client: a program of the package's own configuration with
 * one extra file, the description followed by the line that assigns the client of the contract
 * to `api`. Nothing is written to disk.
 */
function problemsOf(description: string): string[] {
  const source = [
    "import type { Client } from '@onestrand/client';",
    "import type { contract } from './fixtures';",
    description,
    'declare const client: Client<typeof contract>;',
    'export const checked: typeof api = client;',
    '',
  ].join('\n');
  const config = ts.readConfigFile(join(PACKAGE, 'tsconfig.json'), (path) => ts.sys.readFile(path));
  const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, PACKAGE);
  const options = { ...parsed.options, noEmit: true };
  const host = ts.createCompilerHost(options);
  const read = host.getSourceFile.bind(host);
  host.getSourceFile = (name, ...rest) =>
    name === VIRTUAL
      ? ts.createSourceFile(name, source, options.target ?? ts.ScriptTarget.ES2023, true)
      : read(name, ...rest);
  const exists = host.fileExists.bind(host);
  host.fileExists = (name) => name === VIRTUAL || exists(name);
  const program = ts.createProgram([VIRTUAL], options, host);
  return ts
    .getPreEmitDiagnostics(program, program.getSourceFile(VIRTUAL))
    .map((diagnostic) => ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'));
}

describe('the code interface', () => {
  const text = describeCodeInterface(toolbox.offeredTo(owner));

  it('describes every offered tool, nested by the segments of the operation name', () => {
    expect(text).toContain('declare const api: {');
    expect(text).toContain('create(input: {\n      name: string;\n    }): void;');
    expect(text).toContain('/** Lists the customers. */');
    for (const operation of [
      'customers.create',
      'customers.list',
      'invoices.draft.create',
      'invoices.issue',
      'team.wages.set',
    ]) {
      const last = operation.split('.').at(-1);
      expect(text).toContain(`${last}(input:`);
    }
    // A command records a step; a query gives its result.
    expect(text).toMatch(/list\(input: \{\}\): Promise<\{/);
    expect(text).toContain('Needs explicit confirmation');
  });

  it('holds nothing the model may not see and nothing the person may not use', () => {
    expect(text).not.toMatch(/health|phone|commandId|journal|notes/);
    const narrow = describeCodeInterface(toolbox.offeredTo(custom({ customers: 'view' })));
    expect(narrow).toContain('list(');
    expect(narrow).not.toContain('create(');
    expect(narrow).not.toContain('invoices');
  });

  it('type-checks against the client of the same contract', () => {
    expect(problemsOf(text)).toEqual([]);
    expect(
      problemsOf(describeCodeInterface(toolbox.offeredTo(custom({ customers: 'view' })))),
    ).toEqual([]);
  }, 60_000);

  it('fails the check when the text says something the client does not do', () => {
    const wrongInput = text.replace('name: string;', 'name: number;');
    expect(problemsOf(wrongInput)).not.toEqual([]);
    const notThere = text.replace('list(input', 'listing(input');
    expect(problemsOf(notThere)).not.toEqual([]);
    const wrongOutput = text.replace('updatedAt: string;', 'updatedAt: number;');
    expect(problemsOf(wrongOutput)).not.toEqual([]);
  }, 60_000);
});

/** The schemas below are written by hand: they are plain data, not typed by the library. */
const text = (schema: unknown): string => typeText(schema as JsonSchema);

describe('the TypeScript text of a schema', () => {
  it('writes the shapes zod produces', () => {
    expect(text({ type: 'string' })).toBe('string');
    expect(text({ type: 'integer' })).toBe('number');
    expect(text({ enum: ['a', 'b'] })).toBe('"a" | "b"');
    expect(text({ const: 5 })).toBe('5');
    expect(text({ type: ['string', 'null'] })).toBe('string | null');
    expect(text({ anyOf: [{ type: 'string' }, { type: 'boolean' }] })).toBe('string | boolean');
    expect(
      text({
        allOf: [{ type: 'object', properties: { a: { type: 'string' } } }, { type: 'object' }],
      }),
    ).toContain('&');
    expect(text({ type: 'array', items: { type: 'number' } })).toBe('number[]');
    expect(
      text({ type: 'array', items: { anyOf: [{ type: 'string' }, { type: 'number' }] } }),
    ).toBe('(string | number)[]');
    expect(text({ type: 'array', prefixItems: [{ type: 'string' }, { type: 'number' }] })).toBe(
      '[string, number]',
    );
    expect(text({ type: 'object', additionalProperties: { type: 'string' } })).toBe(
      '{\n  [key: string]: string;\n}',
    );
    expect(text({ type: 'object', additionalProperties: true })).toContain('unknown');
    expect(text({ type: 'object' })).toBe('{}');
    expect(
      text({
        properties: { 'a-b': { type: 'string', description: 'x */ y' } },
        required: ['a-b'],
      }),
    ).toContain('"a-b": string;');
  });

  it('writes unknown, never a guess, for what it cannot express', () => {
    expect(text({})).toBe('unknown');
    expect(text({ type: 'weird' })).toBe('unknown');
    expect(text({ $ref: '#/$defs/missing' })).toBe('unknown');
    expect(text({ $ref: 'elsewhere.json' })).toBe('unknown');
    expect(text({ enum: [{ a: 1 }] })).toBe('unknown');
    // A schema that refers to itself ends at a depth instead of never.
    const loop = {
      $defs: { node: { type: 'object', properties: { next: { $ref: '#/$defs/node' } } } },
      $ref: '#/$defs/node',
    };
    expect(text(loop)).toContain('unknown');
  });

  it('follows a reference to a definition of the same document', () => {
    const schema = {
      $defs: { id: { type: 'string' } },
      type: 'object',
      properties: { a: { $ref: '#/$defs/id' } },
      required: ['a'],
    };
    expect(text(schema)).toBe('{\n  a: string;\n}');
  });
});
