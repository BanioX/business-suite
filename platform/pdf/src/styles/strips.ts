import { createContext, pdfBlob, pdfBytes } from '../create';
import {
  BOTTOM,
  CONTENT_WIDTH,
  PAGE,
  TOP,
  TYPE,
  band,
  bodyStyle,
  footers,
  heading,
  lineHeight,
  newPage,
  mutedStyle,
  paragraph,
  room,
  startFlow,
  titleBlock,
  wrap,
  write,
  type Flow,
  type TextStyle,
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

interface StripLine {
  readonly text: string;
  readonly style: TextStyle;
}

function drawStrip(flow: Flow, strip: Strip): void {
  const { doc, colors } = flow.ctx;
  const titleStyle = bodyStyle(flow.ctx, { bold: true });
  const lineStyle = mutedStyle(flow.ctx);
  const textX = PAGE.margin + STRIP.bar + 3.5;
  const hasAside = strip.aside !== undefined;
  const textWidth = CONTENT_WIDTH - STRIP.bar - 3.5 - (hasAside ? STRIP.asideWidth + 3 : 0) - 2;
  const items: StripLine[] = [
    ...wrap(doc, strip.title, textWidth, titleStyle).map((text) => ({ text, style: titleStyle })),
    ...(strip.lines ?? [])
      .flatMap((line) => wrap(doc, line, textWidth, lineStyle))
      .map((text) => ({ text, style: lineStyle })),
  ];
  const heightOf = (part: readonly StripLine[]) =>
    STRIP.padding * 2 + part.reduce((sum, item) => sum + lineHeight(item.style), 0);
  // One band for the lines it holds, from the current position down.
  const paint = (part: readonly StripLine[], withAside: boolean) => {
    const height = heightOf(part);
    const top = flow.y;
    band(doc, { x: PAGE.margin, y: top, width: CONTENT_WIDTH, height }, colors.band);
    const bar = strip.tone === undefined ? colors.accent : colors[strip.tone];
    doc.setFillColor(...bar);
    doc.roundedRect(PAGE.margin, top, STRIP.bar + 1, height, 0.7, 0.7, 'F');
    let y = top + STRIP.padding;
    for (const item of part) {
      write(doc, item.text, textX, y, { ...item.style, baseline: 'top' });
      y += lineHeight(item.style);
    }
    if (withAside && strip.aside !== undefined) {
      write(
        doc,
        cellText(flow.ctx, strip.aside),
        PAGE.width - PAGE.margin - 3,
        top + STRIP.padding,
        { size: TYPE.subtitle, color: colors.ink, bold: true, align: 'right', baseline: 'top' },
        STRIP.asideWidth,
      );
    }
    flow.y = top + height;
  };
  if (heightOf(items) + STRIP.gap <= BOTTOM - TOP) {
    room(flow, heightOf(items) + STRIP.gap);
    paint(items, true);
    flow.y += STRIP.gap;
    return;
  }
  // A strip taller than a page continues as one band per page, with its value on the first.
  const rest = [...items];
  let isFirst = true;
  while (rest.length > 0) {
    const next = rest[0];
    if (next !== undefined) {
      room(flow, heightOf([next]));
    }
    const part: StripLine[] = [];
    while (rest.length > 0) {
      const item = rest[0];
      if (item === undefined || (part.length > 0 && flow.y + heightOf([...part, item]) > BOTTOM)) {
        break;
      }
      part.push(item);
      rest.shift();
    }
    paint(part, isFirst);
    isFirst = false;
    if (rest.length > 0) {
      newPage(flow);
    }
  }
  flow.y += STRIP.gap;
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
