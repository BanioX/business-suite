// Origin: BanioX/Randen apps/web/src/ui/messages.files.ts @ e0f0907 — adapted: only the texts a PDF holds (page number, printed on); the texts of a document to third parties added, with the form of address as a branch
import { SOURCE_LANGUAGE, createCatalogueSet, type CatalogueSet } from '@onestrand/i18n';

/** How a document to a third party addresses its reader (open decision S-07). */
export type Address = 'du' | 'sie';

/**
 * The texts of every PDF, in German (Switzerland): the source of every other language. A document
 * to a third party has its own language, independent of the language of the app on the device
 * (`PdfLanguage`). «ss» instead of «ß», no exclamation mark. The few sentences that speak to the
 * reader stand twice under `form.address`: «du» and «Sie» are an open decision (S-07), so the
 * document names the one it uses and no form is the default.
 */
export const pdfMessages = {
  page: (page: number, pages: number) => `Seite ${page} von ${pages}`,
  printedOn: (date: string) => `Gedruckt am ${date}`,
  /** A list with no rows: the document says so instead of leaving a gap. */
  empty: 'Keine Einträge.',
  /** A price that is not there: the document says so instead of showing a clean total. */
  priceMissing: 'Preis fehlt',
  priceMissingTotal: 'Total unvollständig: Bei mindestens einer Position fehlt der Preis.',
  form: {
    number: 'Nummer',
    date: 'Datum',
    dueOn: 'Fällig am',
    validUntil: 'Gültig bis',
    to: 'An',
    columns: {
      position: 'Pos.',
      description: 'Beschreibung',
      quantity: 'Menge',
      unitPrice: 'Einzelpreis',
      amount: 'Betrag',
    },
    subtotal: 'Zwischensumme',
    total: 'Total',
    notes: 'Bemerkungen',
    address: {
      du: {
        closing: 'Danke für dein Vertrauen.',
        signatureLead: 'Mit deiner Unterschrift bestätigst du dieses Dokument.',
      },
      sie: {
        closing: 'Danke für Ihr Vertrauen.',
        signatureLead: 'Mit Ihrer Unterschrift bestätigen Sie dieses Dokument.',
      },
    },
  },
  signature: {
    title: 'Unterschrift',
    /** Under a drawn signature: who signed. */
    signer: 'Name',
    /** Under a signature that is a typed name, in place of an image. */
    typed: 'getippt',
    signedAt: 'Zeitpunkt',
    /** Europe/Zurich on paper: the data keeps the ISO-UTC moment. */
    checksum: 'Prüfsumme des Dokuments (SHA-256)',
    /** A place for a signature that is not made yet. */
    open: 'Noch nicht unterschrieben',
    place: 'Hier unterschreiben',
  },
  overview: {
    figures: 'Kennzahlen',
  },
  strips: {
    noTime: 'ohne Zeit',
  },
};

export type PdfMessages = typeof pdfMessages;

/** The tag of a language, `de-CH` for the source. */
export type PdfLanguage = string;

/**
 * Every language the PDF has, each resolved once. The platform has de-CH; an edition adds more
 * with `createPdfCatalogues({ 'fr-CH': … })` and hands the set to a document (`catalogues`).
 */
export function createPdfCatalogues(
  translations: Parameters<typeof createCatalogueSet<PdfMessages>>[1] = {},
): CatalogueSet<PdfMessages> {
  return createCatalogueSet(pdfMessages, translations);
}

/** The catalogue of the platform alone: de-CH. */
export const defaultPdfCatalogues: CatalogueSet<PdfMessages> = createPdfCatalogues();

/** The texts of a document in its language: the next language the set has, else de-CH. */
export function pdfTexts(
  language: PdfLanguage = SOURCE_LANGUAGE,
  catalogues: CatalogueSet<PdfMessages> = defaultPdfCatalogues,
): PdfMessages {
  return catalogues.forLanguage(language);
}
