// Origin: BanioX/Randen apps/web/src/ui/pdf/test-helpers.ts @ e0f0907 — adapted: reads bytes, gives the text of each page and the places images were drawn at
import { inflateSync } from 'node:zlib';

/** WinAnsiEncoding beyond Latin-1: byte 0x80 + index → character. */
const WIN_ANSI_HIGH = '€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008dŽ\u008f\u0090‘’“”•–—˜™š›œ\u009džŸ';

function decode(bytes: string): string {
  let out = '';
  for (let index = 0; index < bytes.length; index += 1) {
    const code = bytes.charCodeAt(index);
    out += code >= 0x80 && code <= 0x9f ? (WIN_ANSI_HIGH[code - 0x80] ?? '') : bytes.charAt(index);
  }
  return out;
}

/** The content streams of a PDF, inflated where they are compressed. */
function streams(data: Buffer): string[] {
  const found: string[] = [];
  let at = 0;
  for (;;) {
    const start = data.indexOf('stream', at, 'latin1');
    if (start < 0) {
      return found;
    }
    // «endstream» also contains «stream»: skip it.
    if (data.subarray(Math.max(0, start - 3), start).toString('latin1') === 'end') {
      at = start + 6;
      continue;
    }
    const bodyStart = data[start + 6] === 0x0d ? start + 8 : start + 7;
    const end = data.indexOf('endstream', bodyStart, 'latin1');
    if (end < 0) {
      return found;
    }
    const body = data.subarray(bodyStart, end);
    try {
      found.push(inflateSync(body).toString('latin1'));
    } catch {
      found.push(body.toString('latin1'));
    }
    at = end + 9;
  }
}

/** The strings of the text operators (`(…) Tj`), unescaped and decoded, in drawing order. */
function strings(content: string): string[] {
  const out: string[] = [];
  for (const match of content.matchAll(/\(((?:\\.|[^\\)])*)\)\s*Tj/g)) {
    const raw = (match[1] ?? '').replace(/\\([0-7]{1,3}|.)/g, (_, escaped: string) =>
      /^[0-7]+$/.test(escaped) ? String.fromCharCode(parseInt(escaped, 8)) : escaped,
    );
    out.push(decode(raw));
  }
  return out;
}

/** A text and its baseline position on the page, in mm from the top. */
export interface PlacedText {
  readonly text: string;
  readonly y: number;
}

const A4_HEIGHT_PT = 841.89;
const PT_PER_MM = 72 / 25.4;

function placed(content: string): PlacedText[] {
  const out: PlacedText[] = [];
  for (const match of content.matchAll(/([\d.-]+) ([\d.-]+) Td\s+\(((?:\\.|[^\\)])*)\)\s*Tj/g)) {
    const [text] = strings(`(${match[3] ?? ''}) Tj`);
    out.push({ text: text ?? '', y: (A4_HEIGHT_PT - Number(match[2])) / PT_PER_MM });
  }
  return out;
}

/** An image drawn on a page: its box in points, as the `cm` operator before `Do` has it. */
export interface DrawnImage {
  readonly width: number;
  readonly height: number;
  readonly x: number;
  readonly y: number;
}

function images(content: string): DrawnImage[] {
  const out: DrawnImage[] = [];
  for (const match of content.matchAll(
    /q\s+([\d.-]+) 0 0 ([\d.-]+) ([\d.-]+) ([\d.-]+) cm\s*\/\S+ Do\s+Q/g,
  )) {
    out.push({
      width: Number(match[1]),
      height: Number(match[2]),
      x: Number(match[3]),
      y: Number(match[4]),
    });
  }
  return out;
}

export interface ReadPdf {
  /** Every line of text in drawing order, all pages. */
  lines: string[];
  text: string;
  pages: number;
  /** The lines of each page, in drawing order. */
  perPage: string[][];
  /** The same lines with their vertical position, mm from the top of the page. */
  placed: PlacedText[][];
  images: DrawnImage[];
}

/**
 * What a PDF made by the package says, for tests: the text of every page and the number of pages.
 * Reads compressed content streams, so it checks the file that ships. A page is one content
 * stream that holds text; image data streams hold none.
 */
export function readPdf(bytes: Uint8Array): ReadPdf {
  const data = Buffer.from(bytes);
  const parts = streams(data);
  const perPage = parts.filter((part) => /\bBT\b/.test(part)).map(strings);
  const lines = perPage.flat();
  const positions = parts.filter((part) => /\bBT\b/.test(part)).map(placed);
  const pages = data.toString('latin1').match(/\/Type \/Page\b(?!s)/g)?.length ?? 0;
  return {
    lines,
    text: lines.join('\n'),
    pages,
    perPage,
    placed: positions,
    images: parts.flatMap(images),
  };
}
