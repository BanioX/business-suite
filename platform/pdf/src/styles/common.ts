import type { LocalDate, Rappen } from '@onestrand/core';
import { createContext, type PdfBase } from '../create';
import { day, money, type Flow, type PdfContext } from '../kit';
import type { Letterhead } from '../letterhead';
import { pdfText } from '../text';

/**
 * A value in a cell or a figure. Text is printed as it is; a day and an amount go through the
 * core, so a date reads «28.11.2026» and money «CHF 4’820.00», never a float. `money: null` is a
 * price that is not there: the document says so instead of showing a clean number.
 */
export type Cell = string | { readonly date: LocalDate } | { readonly money: Rappen | null };

/** The text of a cell, as printed. */
export function cellText(ctx: PdfContext, cell: Cell): string {
  if (typeof cell === 'string') {
    return cell;
  }
  if ('date' in cell) {
    return day(cell.date);
  }
  return cell.money === null ? ctx.texts.priceMissing : money(ctx, cell.money);
}

/** Every document the package makes: the bytes, the number of pages, and a Blob for printing. */
export interface BuiltPdf {
  readonly bytes: Uint8Array;
  readonly pages: number;
  /** The file as a Blob of type `application/pdf`: what `buildPdf` of the print button returns. */
  toBlob: () => Blob;
}

/** What the three styles share: the base and an optional letterhead on the first page. */
export interface PdfDocumentBase extends PdfBase {
  readonly letterhead?: Letterhead | undefined;
}

/** A flow that writes a quiet line with the title at the top of every page after the first. */
export function continuedFlow(flow: Flow, title: string): void {
  flow.onNewPage = () => {
    const { doc, colors } = flow.ctx;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...colors.muted);
    doc.text(pdfText(title), 18, 12, { baseline: 'top' });
    flow.y += 6;
  };
}

export { createContext };
