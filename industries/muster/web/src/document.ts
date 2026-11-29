import type { Entry } from '@onestrand-industry/muster';
import { rappen, type LocalDate } from '@onestrand/core';
import { buildFormPdf, type BuiltPdf } from '@onestrand/pdf';
import type { DocumentLetterhead, PaletteSource } from '@onestrand/shell';
import type { MusterMessages } from '../messages';

/**
 * The form of address of the documents of `muster`: «du», because the documents of the
 * reference industry stay inside the business. Whether a document to a third party says «du» or
 * «Sie» is the open decision S-07 (docs/entscheide.md); the form takes it as a parameter without
 * a default, so `muster` says it on its own.
 */
export const MUSTER_DOCUMENT_ADDRESS = 'du';

export interface EntryPdfInput {
  readonly entry: Entry;
  readonly texts: MusterMessages['screens']['muster.document'];
  readonly letterhead: DocumentLetterhead;
  readonly theme: PaletteSource;
  readonly printedOn: LocalDate;
}

/**
 * The document of an entry in the style «Formular»: a proof that names the entry and its day,
 * with the letterhead of the business and one empty place to sign on paper. A Formular wants an
 * amount per position, and an entry has none: it carries 0 Rappen and says so in its note
 * (debt TD-305).
 */
export function buildEntryPdf({
  entry,
  texts,
  letterhead,
  theme,
  printedOn,
}: EntryPdfInput): BuiltPdf {
  return buildFormPdf({
    title: texts.title,
    kind: texts.kind,
    address: MUSTER_DOCUMENT_ADDRESS,
    printedOn,
    date: entry.on,
    theme,
    letterhead,
    positions: [{ description: entry.title, detail: texts.description, amount: rappen(0) }],
    notes: texts.note,
    signatures: [null],
  });
}
