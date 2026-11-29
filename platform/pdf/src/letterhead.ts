import { PdfError } from './errors';
import { fitInBox, imageData, imageInfo, logoProblem } from './image';
import { PAGE, TYPE, lineHeight, rule, type Flow, write, type TextStyle, wrap } from './kit';

/** Name, address and logo of the business: the head of the first page of a document to third parties. */
export interface Letterhead {
  readonly name: string;
  /** Address and contact, one line each (street, place, phone, address of the business). */
  readonly lines?: readonly string[] | undefined;
  /** The logo as PNG or JPEG bytes. Without one the head is complete with the name alone. */
  readonly logo?: Uint8Array | undefined;
}

/** The box a logo is scaled into, in millimetres: wide enough for a wordmark, low enough for a square mark. */
export const LOGO_BOX = { width: 44, height: 18 } as const;

/**
 * Draws the letterhead at the top of the first page: the name in bold, the lines of the address
 * quiet beneath it, the logo in `LOGO_BOX` at the right, scaled and never stretched, a hairline
 * below. Throws `PdfError` (`bad_image`) for logo bytes that are neither a PNG nor a JPEG, whose data
 * is cut, or whose sides differ by more than 20 to 1 (`logoProblem`): the edition checks a logo
 * with `imageInfo` and `logoProblem` when it stores it.
 */
export function drawLetterhead(flow: Flow, letterhead: Letterhead): void {
  const { doc, colors } = flow.ctx;
  const top = flow.y;
  const nameStyle: TextStyle = { size: 13, color: colors.ink, bold: true };
  const lineStyle: TextStyle = { size: TYPE.small, color: colors.muted };
  let textWidth = PAGE.width - 2 * PAGE.margin;

  if (letterhead.logo !== undefined) {
    const info = imageInfo(letterhead.logo);
    if (info === null) {
      throw new PdfError('bad_image', 'The logo is neither a PNG nor a JPEG');
    }
    if (logoProblem(info) !== null) {
      throw new PdfError('bad_image', 'The logo is too long and thin to be seen in its box');
    }
    const size = fitInBox(info, LOGO_BOX);
    // Right-aligned at the margin, on the top line of the head.
    try {
      doc.addImage(
        imageData(letterhead.logo, info.format),
        info.format,
        PAGE.width - PAGE.margin - size.width,
        top,
        size.width,
        size.height,
      );
    } catch {
      // jsPDF throws a RangeError for a header that is right and data that is cut.
      throw new PdfError('bad_image', 'The logo cannot be read: its data is cut or damaged');
    }
    textWidth -= LOGO_BOX.width + 6;
  }

  let y = top;
  for (const line of wrap(doc, letterhead.name, textWidth, nameStyle)) {
    write(doc, line, PAGE.margin, y, { ...nameStyle, baseline: 'top' });
    y += lineHeight(nameStyle);
  }
  for (const line of letterhead.lines ?? []) {
    for (const part of wrap(doc, line, textWidth, lineStyle)) {
      write(doc, part, PAGE.margin, y, { ...lineStyle, baseline: 'top' });
      y += lineHeight(lineStyle);
    }
  }
  const bottom = Math.max(y, letterhead.logo === undefined ? y : top + LOGO_BOX.height);
  rule(doc, bottom + 3, { color: colors.lineStrong, width: 0.3 });
  flow.y = bottom + 3 + 8;
}
