import {
  startFlow,
  titleBlock,
  heading,
  table,
  band,
  paragraph,
  write,
  mutedStyle,
  footers,
  PAGE,
  CONTENT_WIDTH,
  TYPE,
  room,
  type Flow,
  type PdfContext,
} from '../kit';
import { createContext, pdfBlob, pdfBytes } from '../create';
import { drawLetterhead } from '../letterhead';
import { cellText, continuedFlow, type BuiltPdf, type Cell, type PdfDocumentBase } from './common';

/** A key figure: a label, the value, an optional note under it. */
export interface Figure {
  readonly label: string;
  readonly value: Cell;
  readonly note?: string | undefined;
}

export interface OverviewColumn {
  readonly header: string;
  /** Share of the width; the widths are weights. */
  readonly width: number;
  readonly align?: 'left' | 'right' | undefined;
  readonly bold?: boolean | undefined;
}

export interface OverviewSection {
  readonly heading: string;
  /** Up to four key figures side by side, more on the next line. */
  readonly figures?: readonly Figure[] | undefined;
  /** A list: columns and rows of cells. A list with no rows says so. */
  readonly list?: {
    readonly columns: readonly OverviewColumn[];
    readonly rows: readonly (readonly Cell[])[];
  };
}

/** The style «Übersicht»: key figures and lists, for a report on the state of the business. */
export interface OverviewDocument extends PdfDocumentBase {
  /** The small heading above the title: the kind of paper. */
  readonly kicker: string;
  readonly subtitle?: string | undefined;
  readonly sections: readonly OverviewSection[];
}

const FIGURES_PER_ROW = 4;
const FIGURE_GAP = 3;
const FIGURE_HEIGHT = 17;

function drawFigures(flow: Flow, figures: readonly Figure[]): void {
  const { doc, colors } = flow.ctx;
  const columns = Math.min(FIGURES_PER_ROW, figures.length);
  const width = (CONTENT_WIDTH - FIGURE_GAP * (columns - 1)) / columns;
  figures.forEach((figure, index) => {
    const column = index % FIGURES_PER_ROW;
    if (column === 0) {
      room(flow, FIGURE_HEIGHT + FIGURE_GAP);
    }
    const x = PAGE.margin + column * (width + FIGURE_GAP);
    band(doc, { x, y: flow.y, width, height: FIGURE_HEIGHT }, colors.band);
    write(
      doc,
      figure.label,
      x + 3,
      flow.y + 3.2,
      mutedStyle(flow.ctx, { baseline: 'top' }),
      width - 6,
    );
    write(
      doc,
      cellText(flow.ctx, figure.value),
      x + 3,
      flow.y + 8,
      { size: 13, color: colors.ink, bold: true, baseline: 'top' },
      width - 6,
    );
    if (figure.note !== undefined) {
      write(
        doc,
        figure.note,
        x + 3,
        flow.y + 13.5,
        mutedStyle(flow.ctx, { size: TYPE.footer, baseline: 'top' }),
        width - 6,
      );
    }
    if (column === columns - 1 || index === figures.length - 1) {
      flow.y += FIGURE_HEIGHT + FIGURE_GAP;
    }
  });
  flow.y += 2;
}

function drawSection(flow: Flow, ctx: PdfContext, section: OverviewSection): void {
  heading(flow, section.heading);
  if (section.figures !== undefined && section.figures.length > 0) {
    drawFigures(flow, section.figures);
  }
  const list = section.list;
  if (list !== undefined) {
    if (list.rows.length === 0) {
      paragraph(flow, ctx.texts.empty, mutedStyle(ctx, { size: TYPE.body }), { after: 4 });
    } else {
      table(
        flow,
        list.columns.map((column, index) => ({
          header: column.header,
          width: column.width,
          align: column.align,
          bold: column.bold,
          text: (row: readonly Cell[]) => {
            const cell = row[index];
            return cell === undefined ? '' : cellText(ctx, cell);
          },
        })),
        list.rows,
      );
      flow.y += 5;
    }
  }
  flow.y += 2;
}

/** Makes the PDF of an overview. */
export function buildOverviewPdf(document: OverviewDocument): BuiltPdf {
  const ctx = createContext(document);
  const flow = startFlow(ctx);
  if (document.letterhead !== undefined) {
    drawLetterhead(flow, document.letterhead);
  }
  titleBlock(flow, { kicker: document.kicker, title: document.title, subtitle: document.subtitle });
  continuedFlow(flow, document.title);
  for (const section of document.sections) {
    drawSection(flow, ctx, section);
  }
  footers(ctx, { label: document.title, printedOn: document.printedOn });
  return { bytes: pdfBytes(ctx), pages: ctx.doc.getNumberOfPages(), toBlob: () => pdfBlob(ctx) };
}
