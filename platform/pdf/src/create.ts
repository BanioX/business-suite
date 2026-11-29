// Origin: BanioX/Randen apps/web/src/ui/pdf/create.ts @ e0f0907 — adapted: jsPDF is imported statically (a pure package imports with statements only; the edition loads this package when the first PDF is built); no label format; the file carries the day, not the time, so equal data gives equal bytes
import { DEFAULT_CURRENCY, type CurrencyCode, type LocalDate } from '@onestrand/core';
import { SOURCE_LANGUAGE, type CatalogueSet } from '@onestrand/i18n';
import { jsPDF } from 'jspdf';
import { pdfColorsOf, type PdfThemeSource } from './colors';
import type { PdfContext } from './kit';
import { pdfTexts, type PdfLanguage, type PdfMessages } from './messages';
import { pdfText } from './text';

/** What every document of the package takes, whatever its style. */
export interface PdfBase {
  /** The title in the properties of the file and the label in the footer. */
  title: string;
  /** The day printed in the footer, and the day the file carries. A Swiss calendar day. */
  printedOn: LocalDate;
  /** The theme of the edition; print uses its light palette always. */
  theme: PdfThemeSource;
  /** The language of this document, independent of the language of the app. Default `de-CH`. */
  language?: PdfLanguage | undefined;
  /** The languages the edition has (`createPdfCatalogues`). Default: de-CH only. */
  catalogues?: CatalogueSet<PdfMessages> | undefined;
  /** The currency of the amounts. Default CHF. */
  currency?: CurrencyCode | undefined;
}

/** 32 hexadecimal digits from a text: the same input gives the same file id. */
function fileIdOf(text: string): string {
  let a = 0x811c9dc5;
  let b = 0x01000193;
  let c = 0x9e3779b9;
  let d = 0x85ebca6b;
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    a = Math.imul(a ^ code, 0x01000193) >>> 0;
    b = Math.imul(b + code, 0x85ebca6b) >>> 0;
    c = Math.imul(c ^ (code << 3), 0xc2b2ae35) >>> 0;
    d = Math.imul(d + (a ^ b), 0x27d4eb2f) >>> 0;
  }
  return [a, b, c, d].map((part) => part.toString(16).padStart(8, '0')).join('');
}

/**
 * Starts a PDF, A4 portrait, in the colours of the edition and the texts of the document language.
 * The file carries the day of printing and a file id made from title and day, so the same data
 * gives the same bytes: a checksum of a document stays what it was when it was shown.
 */
export function createContext(base: PdfBase): PdfContext {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
  const language = base.language ?? SOURCE_LANGUAGE;
  doc.setProperties({ title: pdfText(base.title), creator: 'Onestrand' });
  // jsPDF types its list of tags; a tag outside it is written as it is.
  doc.setLanguage(language as Parameters<jsPDF['setLanguage']>[0]);
  doc.setCreationDate(new Date(`${base.printedOn}T12:00:00Z`));
  doc.setFileId(fileIdOf(`${base.title}\n${base.printedOn}`));
  return {
    doc,
    colors: pdfColorsOf(base.theme),
    texts: pdfTexts(language, base.catalogues),
    currency: base.currency ?? DEFAULT_CURRENCY,
  };
}

/** The finished PDF as bytes. */
export function pdfBytes(ctx: PdfContext): Uint8Array<ArrayBuffer> {
  return new Uint8Array(ctx.doc.output('arraybuffer'));
}

/** The finished PDF as a Blob: what `PrintPdf.buildPdf` of `@onestrand/web-device` returns. */
export function pdfBlob(ctx: PdfContext): Blob {
  return new Blob([pdfBytes(ctx)], { type: 'application/pdf' });
}
