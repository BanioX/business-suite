// Origin: BanioX/Randen apps/web/src/ui/pdf/kit.ts @ e0f0907 — adapted: the colours come from the theme of the edition (light palette, print is always light) instead of fixed brand colours; neutral names
import { PdfError } from './errors';

/** Red, green and blue, 0 to 255. */
export type Rgb = readonly [number, number, number];

/**
 * The part of a theme the PDF reads: the light palette. `Theme` of `@onestrand/ui` fits, and this
 * package does not import the kit: the logic of a PDF runs without React and without the kit.
 */
export interface PdfThemeSource {
  readonly light: {
    readonly fg: string;
    readonly muted: string;
    readonly line: string;
    readonly 'line-strong': string;
    readonly accent: string;
    readonly 'accent-strong': string;
    readonly 'surface-muted': string;
    readonly app: string;
    readonly bad: string;
    readonly ok: string;
    readonly warn: string;
  };
}

/** The colours of a page on paper, by role. Always light: ink on white, even when the device is dark. */
export interface PdfColors {
  /** Text. */
  readonly ink: Rgb;
  /** Quiet text: labels, the second line. */
  readonly muted: Rgb;
  /** Hairlines. */
  readonly line: Rgb;
  /** Lines that must be seen. */
  readonly lineStrong: Rgb;
  /** The mark of the edition as a surface: the bar of a strip. */
  readonly accent: Rgb;
  /** The mark of the edition as text and rule: headings, the rule under a title. */
  readonly accentStrong: Rgb;
  /** A quiet band behind a key figure or a total. */
  readonly band: Rgb;
  /** The ground of the app, a breath off white. */
  readonly ground: Rgb;
  /** What is wrong or missing. */
  readonly bad: Rgb;
  readonly ok: Rgb;
  readonly warn: Rgb;
  readonly white: Rgb;
}

const HEX = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i;

/** `#rrggbb` as numbers. Throws `PdfError` with `bad_color` for any other form. */
export function parseHex(value: string): Rgb {
  const match = HEX.exec(value);
  if (match === null) {
    throw new PdfError('bad_color', `A colour of the theme is no #rrggbb: «${value}»`);
  }
  const [, red = '0', green = '0', blue = '0'] = match;
  return [parseInt(red, 16), parseInt(green, 16), parseInt(blue, 16)];
}

/** The colours of a PDF from the light palette of a theme. */
export function pdfColorsOf(theme: PdfThemeSource): PdfColors {
  const { light } = theme;
  return Object.freeze({
    ink: parseHex(light.fg),
    muted: parseHex(light.muted),
    line: parseHex(light.line),
    lineStrong: parseHex(light['line-strong']),
    accent: parseHex(light.accent),
    accentStrong: parseHex(light['accent-strong']),
    band: parseHex(light['surface-muted']),
    ground: parseHex(light.app),
    bad: parseHex(light.bad),
    ok: parseHex(light.ok),
    warn: parseHex(light.warn),
    white: [255, 255, 255] as const,
  });
}
