import { catalogueTexts, DE_CH_TEXT_RULES, textProblems } from '@onestrand/testing';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CLI_MESSAGES, say, toCsv } from '../src';

const SRC = join(import.meta.dirname, '..', 'src');
const sources = readdirSync(SRC)
  .filter((name) => name.endsWith('.ts'))
  .map((name) => ({ name, code: readFileSync(join(SRC, name), 'utf8') }));

const BIN = {
  name: 'bin/onestrand.mjs',
  code: readFileSync(join(import.meta.dirname, '..', 'bin', 'onestrand.mjs'), 'utf8'),
};

/** The Node modules the package may import: the same list as `NODE_MODULES_ALLOWED` of the lint. */
const ALLOWED_NODE = new Set([
  'fs',
  'fs/promises',
  'path',
  'crypto',
  'readline',
  'stream',
  'url',
  'process',
]);

/** Every module named by an import, an export-from, a dynamic import or a require. */
function specifiers(code: string): string[] {
  const found: string[] = [];
  for (const match of code.matchAll(
    /(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+|\brequire\s*\(\s*)['"]([^'"]+)['"]/g,
  )) {
    found.push(match[1] ?? '');
  }
  return found;
}

/** Comments do not count, texts in the code do. */
function withoutComments(code: string): string {
  return code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
}

describe('no network', () => {
  it('imports no module that talks to a network or starts another program', () => {
    const forbidden =
      /from\s+['"](?:node:)?(?:http|https|http2|net|dns|dns\/promises|dgram|tls|child_process|cluster|worker_threads|undici)['"]/;
    for (const { name, code } of sources) {
      expect(forbidden.test(withoutComments(code)), name).toBe(false);
    }
  });

  it('imports only modules of Node on the allow list, and the packages below it', () => {
    for (const { name, code } of [...sources, BIN]) {
      for (const specifier of specifiers(withoutComments(code))) {
        const local = specifier.startsWith('.') || specifier.startsWith('@onestrand/');
        const node = specifier.replace(/^node:/, '');
        expect(local || ALLOWED_NODE.has(node), `${name}: ${specifier}`).toBe(true);
      }
    }
  });

  it('calls no network global, no loader of modules and no global object', () => {
    for (const { name, code } of [...sources, BIN]) {
      const bare = withoutComments(code);
      expect(
        /\bfetch\b|\bXMLHttpRequest\b|\bWebSocket\b|\bEventSource\b|\bcreateRequire\b|\bglobalThis\b|\bprocess\.(binding|dlopen)\b|\beval\s*\(|\bnew\s+Function\b/.test(
          bare,
        ),
        name,
      ).toBe(false);
    }
    for (const { name, code } of sources) {
      expect(/\bimport\s*\(|\brequire\s*\(/.test(withoutComments(code)), name).toBe(false);
    }
  });

  it('reads no environment variable and no argument beyond the ones it is given', () => {
    for (const { name, code } of sources) {
      expect(/process\.(env|argv)/.test(withoutComments(code)), name).toBe(false);
    }
    // The start file hands over its own arguments and nothing else of the process.
    expect(withoutComments(BIN.code).includes('process.env')).toBe(false);
  });

  it('has no German text in the start file: its one line is English, for developers', () => {
    expect(/[äöüÄÖÜß«»]/.test(BIN.code)).toBe(false);
  });

  it('has the test that the checks above can fail', () => {
    const forbidden = /from\s+['"](?:node:)?(?:http|https)['"]/;
    expect(forbidden.test("import { get } from 'node:https';")).toBe(true);
    expect(specifiers("import { createRequire } from 'node:module';")).toEqual(['node:module']);
    expect(specifiers('const x = await import(\'node:vm\'); import y from "fs";')).toEqual([
      'node:vm',
      'fs',
    ]);
    expect(/\bglobalThis\b/.test('globalThis.fetch')).toBe(true);
  });
});

describe('the texts', () => {
  it('follow the rules of de-CH: ss, no exclamation, «du»', () => {
    expect(textProblems(CLI_MESSAGES, { rules: DE_CH_TEXT_RULES })).toEqual([]);
    expect(catalogueTexts(CLI_MESSAGES).length).toBeGreaterThan(30);
  });

  it('fills the placeholders and leaves an unknown one in place', () => {
    expect(say('previewTableCount', { table: 'a', count: 2 })).toBe('  a: 2');
    expect(say('previewTableCount', { table: 'a' })).toBe('  a: {count}');
  });
});

describe('toCsv', () => {
  it('takes the columns in order of appearance and quotes what needs it', () => {
    expect(toCsv([{ a: 1, b: 'x,y' }, { a: null, c: { k: 1 }, b: 'a"b' }, { a: true }])).toBe(
      'a,b,c\n1,"x,y",\n,"a""b","{""k"":1}"\ntrue,,\n',
    );
    expect(toCsv([{ a: 'zeile\nzwei', b: undefined, c: 10n }])).toBe('a,b,c\n"zeile\nzwei",,10\n');
  });

  it('puts an apostrophe before a text that a spreadsheet would calculate, in texts only', () => {
    expect(
      toCsv([{ a: '=1+1', b: '+7', c: '-x', d: '@sum', e: '\tTab', f: '\rCR', g: -5, h: 'a=b' }]),
    ).toBe("a,b,c,d,e,f,g,h\n'=1+1,'+7,'-x,'@sum,'\tTab,\"'\rCR\",-5,a=b\n");
  });

  it('gives no text for no rows', () => {
    expect(toCsv([])).toBe('');
    expect(toCsv([{}])).toBe('');
  });
});
