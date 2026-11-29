import { describe, expect, it } from 'vitest';
import { musterMessages as webMessages } from '../../industries/muster/web/messages.ts';
import { musterMessages as patternMessages } from '../../industries/muster/core/test/messages.ts';

// The catalogue of `muster` stands twice: whole in its web part (`industries/muster/web/messages.ts`,
// which `pnpm check:industry` reads first) and as its register part among the tests of the pure
// part, the pattern that `pnpm industry:new` copies (it copies the pure part only, debt TD-318).
// This test holds the two together, so the copy cannot drift.
describe('the catalogue of muster', () => {
  it('says the same for every id of the registers in the web part and in the pattern', () => {
    const register = Object.fromEntries(
      Object.entries(webMessages).filter(
        ([section]) => !['nav', 'capture', 'screens'].includes(section),
      ),
    );
    expect(register).toEqual(patternMessages);
  });
});
