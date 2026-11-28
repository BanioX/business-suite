import { catalogueTexts, DE_CH_TEXT_RULES, textProblems } from '@onestrand/testing';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CLI_MESSAGES, say, toCsv } from '../src';

const SRC = join(import.meta.dirname, '..', 'src');
const sources = readdirSync(SRC)
  .filter((name) => name.endsWith('.ts'))
  .map((name) => ({ name, code: readFileSync(join(SRC, name), 'utf8') }));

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

  it('calls no network global and no dynamic import', () => {
    for (const { name, code } of sources) {
      const bare = withoutComments(code);
      expect(
        /\bfetch\s*\(|\bXMLHttpRequest\b|\bWebSocket\b|\bEventSource\b|\bimport\s*\(/.test(bare),
        name,
      ).toBe(false);
    }
  });

  it('reads no environment variable and no argument beyond the ones it is given', () => {
    for (const { name, code } of sources) {
      expect(/process\.(env|argv)/.test(withoutComments(code)), name).toBe(false);
    }
  });

  it('has the test that the checks above can fail', () => {
    const forbidden = /from\s+['"](?:node:)?(?:http|https)['"]/;
    expect(forbidden.test("import { get } from 'node:https';")).toBe(true);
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

  it('gives no text for no rows', () => {
    expect(toCsv([])).toBe('');
    expect(toCsv([{}])).toBe('');
  });
});
