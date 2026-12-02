// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseHeadersFile, securityProblems } from '@onestrand/testing';
import { describe, expect, it } from 'vitest';

const read = (path: string) =>
  readFileSync(fileURLToPath(new URL(`../${path}`, import.meta.url)), 'utf8');
const headers = read('public/_headers');
const html = read('index.html');

describe('the policy of the edition', () => {
  it('passes the standard test of security over _headers and index.html', () => {
    expect(securityProblems({ headers, html }, { title: 'Onestrand CRM' })).toEqual([]);
  });

  it("allows only 'self' in the content security policy, and blob: and data: for pictures", () => {
    const [rule] = parseHeadersFile(headers);
    const policy = rule?.headers.find(([name]) => name.toLowerCase() === 'content-security-policy');
    const directives = (policy?.[1] ?? '')
      .split(';')
      .map((part) => part.trim().split(/\s+/))
      .filter((parts) => parts[0] !== '' && parts[0] !== undefined);
    expect(directives.length).toBeGreaterThan(5);
    for (const [name, ...sources] of directives) {
      const allowed = name === 'img-src' ? ["'self'", 'data:', 'blob:'] : ["'self'", "'none'"];
      for (const source of sources) {
        expect(allowed, `${String(name)} ${source}`).toContain(source);
      }
    }
  });

  it('opens the camera for the app alone, and never the location', () => {
    const [rule] = parseHeadersFile(headers);
    const permissions = rule?.headers.find(([name]) => name.toLowerCase() === 'permissions-policy');
    expect(permissions?.[1]).toContain('camera=(self)');
    expect(permissions?.[1]).toContain('geolocation=()');
  });

  it('keeps the app out of search engines, in the headers and in the page', () => {
    expect(headers).toMatch(/X-Robots-Tag:\s*noindex/);
    expect(html).toMatch(/<meta name="robots" content="noindex, nofollow"/);
  });
});
