import { createContext, pdfBlob, pdfBytes } from '../create';
import {
  CONTENT_WIDTH,
  PAGE,
  TYPE,
  band,
  bodyStyle,
  footers,
  heading,
  lineHeight,
  mutedStyle,
  paragraph,
  room,
  startFlow,
  titleBlock,
  wrap,
  write,
  type Flow,
} from '../kit';
import { drawLetterhead } from '../letterhead';
import { cellText, continuedFlow, type BuiltPdf, type Cell, type PdfDocumentBase } from './common';

/** One row of a daily sheet: a strip with a title, lines under it and a value at the right. */
export interface Strip {
  readonly title: string;
  /** Lines under the title: place, task, what to bring. */
  readonly lines?: readonly string[] | undefined;
  /** At the right: a time, a number, an amount. */
  readonly aside?: Cell | undefined;
  /** The bar at the left: the mark of the edition by default, or a status colour with a word in the lines. */
  readonly tone?: 'ok' | 'warn' | 'bad' | undefined;
}

export interface StripGroup {
  readonly heading?: string | undefined;
  readonly strips: readonly Strip[];
}

/** The style «Streifen»: one strip per row, for daily sheets and lists to tick off. */
export interface StripsDocument extends PdfDocumentBase {
  readonly kicker: string;
  readonly subtitle?: string | undefined;
  readonly groups: readonly StripGroup[];
}

const STRIP = { padding: 2.6, gap: 2.4, bar: 1.4, asideWidth: 34 } as const;

function drawStrip(flow: Flow, strip: Strip): void {
  const { doc, colors } = flow.ctx;
  const titleStyle = bodyStyle(flow.ctx, { bold: true });
  const lineStyle = mutedStyle(flow.ctx);
  const textX = PAGE.margin + STRIP.bar + 3.5;
  const hasAside = strip.aside !== undefined;
  const textWidth = CONTENT_WIDTH - STRIP.bar - 3.5 - (hasAside ? STRIP.asideWidth + 3 : 0) - 2;
  const titleLines = wrap(doc, strip.title, textWidth, titleStyle);
  const lines = (strip.lines ?? []).flatMap((line) => wrap(doc, line, textWidth, lineStyle));
  const height =
    STRIP.padding * 2 +
    titleLines.length * lineHeight(titleStyle) +
    lines.length * lineHeight(lineStyle);
  room(flow, height + STRIP.gap);
  const top = flow.y;
  band(doc, { x: PAGE.margin, y: top, width: CONTENT_WIDTH, height }, colors.band);
  const bar = strip.tone === undefined ? colors.accent : colors[strip.tone];
  doc.setFillColor(...bar);
  doc.roundedRect(PAGE.margin, top, STRIP.bar + 1, height, 0.7, 0.7, 'F');
  let y = top + STRIP.padding;
  for (const line of titleLines) {
    write(doc, line, textX, y, { ...titleStyle, baseline: 'top' });
    y += lineHeight(titleStyle);
  }
  for (const line of lines) {
    write(doc, line, textX, y, { ...lineStyle, baseline: 'top' });
    y += lineHeight(lineStyle);
  }
  if (strip.aside !== undefined) {
    write(
      doc,
      cellText(flow.ctx, strip.aside),
      PAGE.width - PAGE.margin - 3,
      top + STRIP.padding,
      { size: TYPE.subtitle, color: colors.ink, bold: true, align: 'right', baseline: 'top' },
      STRIP.asideWidth,
    );
  }
  flow.y = top + height + STRIP.gap;
}

/** Makes the PDF of a daily sheet. */
export function buildStripsPdf(document: StripsDocument): BuiltPdf {
  const ctx = createContext(document);
  const flow = startFlow(ctx);
  if (document.letterhead !== undefined) {
    drawLetterhead(flow, document.letterhead);
  }
  titleBlock(flow, { kicker: document.kicker, title: document.title, subtitle: document.subtitle });
  continuedFlow(flow, document.title);
  const total = document.groups.reduce((sum, group) => sum + group.strips.length, 0);
  if (total === 0) {
    paragraph(flow, ctx.texts.empty, mutedStyle(ctx, { size: TYPE.body }));
  }
  for (const group of document.groups) {
    if (group.heading !== undefined) {
      heading(flow, group.heading, 14);
    }
    for (const strip of group.strips) {
      drawStrip(flow, strip);
    }
    flow.y += 3;
  }
  footers(ctx, { label: document.title, printedOn: document.printedOn });
  return { bytes: pdfBytes(ctx), pages: ctx.doc.getNumberOfPages(), toBlob: () => pdfBlob(ctx) };
}
