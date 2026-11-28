/** What can go wrong when a document is made, as a code a caller can read. */
export const PDF_ERROR_CODES = ['bad_color', 'bad_image', 'bad_input'] as const;
export type PdfErrorCode = (typeof PDF_ERROR_CODES)[number];

/** An error of the programme (a wrong colour, an image that is none), never an error of the person. */
export class PdfError extends Error {
  readonly code: PdfErrorCode;

  constructor(code: PdfErrorCode, message: string) {
    super(message);
    this.name = 'PdfError';
    this.code = code;
  }
}
