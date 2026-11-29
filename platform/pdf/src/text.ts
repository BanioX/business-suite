// Origin: BanioX/Randen apps/web/src/ui/pdf/kit.ts @ e0f0907 — adapted: pdfText and the helpers under it, moved into a file of their own; the code is the same
/** The characters of the standard font beyond Latin-1 (WinAnsiEncoding). */
const WIN_ANSI_EXTRA = new Set('€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ');

/** True for a character the standard font draws: Latin-1 and the WinAnsi extras, and «\n». */
function drawable(char: string): boolean {
  const code = char.codePointAt(0) ?? 0;
  const latin1 = (code >= 0x20 && code <= 0x7e) || (code >= 0xa0 && code <= 0xff);
  return char === '\n' || (latin1 && code !== 0xad) || WIN_ANSI_EXTRA.has(char);
}

/** Letters with a stroke have no decomposition: their base letter, by hand. */
const STROKED: Partial<Record<string, string>> = {
  Đ: 'D',
  đ: 'd',
  Ł: 'L',
  ł: 'l',
  Ħ: 'H',
  ħ: 'h',
  ı: 'i',
};

/** Symbols with a meaning, in the characters the font has. */
const SYMBOLS: Partial<Record<string, string>> = {
  '≥': '>=',
  '≤': '<=',
  '≠': '!=',
  '→': '->',
  '←': '<-',
  '′': "'",
  '″': '"',
};

/**
 * A character the font lacks, as close as the font gets. A letter decomposes into its base
 * letter and its accents (NFKD), and the accents go: «Ć» becomes «C». NFKD also opens the
 * compatibility forms: the ligature «ﬂ» becomes «fl», «℃» becomes «°C», «⅓» becomes «1/3»
 * (its fraction slash as «/»). A few symbols with a meaning have a spelled form («≥» becomes
 * «>=»). A letter with no stand-in prints «?», so the loss is seen; a symbol with none is left out.
 */
function nearest(char: string): string {
  const spelled = SYMBOLS[char];
  if (spelled !== undefined) {
    return spelled;
  }
  const base = STROKED[char] ?? char.normalize('NFKD').replace(/\p{M}/gu, '').replace(/⁄/g, '/');
  let out = '';
  for (const part of base) {
    if (drawable(part)) {
      out += part;
    }
  }
  return out === '' && /\p{L}/u.test(char) ? '?' : out;
}

/**
 * Text the standard font can draw. Thin and narrow spaces become spaces, other dashes a hyphen.
 * A letter the font does not know becomes its base letter («Ćevapčići» prints «Cevapcici»),
 * while letters it has stay as they are (ä, é, ç, ñ, ß, Œ). What has no such stand-in (emoji,
 * most symbols) is left out: jsPDF would print it as garbage otherwise. A letter of another
 * script («Ольга») prints «?» for each letter, never nothing (TD-142).
 */
export function pdfText(value: string): string {
  // NFC first: an «ö» typed as «o» and a combining diaeresis is the «ö» the font has.
  const normal = value
    .normalize('NFC')
    .replace(/[\t\u2000-\u200A\u202F\u205F\u3000]/g, ' ')
    .replace(/[‐‑−]/g, '-')
    .replace(/\r\n?/g, '\n');
  let out = '';
  for (const char of normal) {
    out += drawable(char) ? char : nearest(char);
  }
  return out;
}
