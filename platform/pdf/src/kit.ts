// Origin: BanioX/Randen apps/web/src/ui/pdf/kit.ts @ e0f0907 — adapted: neutral names; colours and texts travel in a context (theme of the edition, catalogue of the document language); money and dates only through @onestrand/core; page numbers from the catalogue; bars, columns and pills left out
import {
  formatMoney,
  formatSwissDate,
  type CurrencyCode,
  type LocalDate,
  type Rappen,
} from '@onestrand/core';
import type { jsPDF } from 'jspdf';
import type { PdfColors, Rgb } from './colors';
import type { PdfMessages } from './messages';
import { pdfText } from './text';

/** What every drawing function needs: the page maker, the colours of the edition, the texts of the document. */
export interface PdfContext {
  readonly doc: jsPDF;
  readonly colors: PdfColors;
  readonly texts: PdfMessages;
  /** The currency of the amounts in this document. */
  readonly currency: CurrencyCode;
}

/** A4 in millimetres and the margin of every page. */
export const PAGE = { width: 210, height: 297, margin: 18 } as const;
/** The width between the margins. */
export const CONTENT_WIDTH = PAGE.width - 2 * PAGE.margin;
/** Where the footer line sits. */
export const FOOTER = PAGE.height - 14;
/** Where content begins on a page. */
export const TOP = 20;
/** Content ends here, so it never meets the footer. */
export const BOTTOM = FOOTER - 5;

/** The type scale in points: every size of a document is one of these. */
export const TYPE = {
  title: 24,
  subtitle: 13,
  heading: 9.5,
  body: 10,
  table: 9.5,
  small: 8.5,
  footer: 8,
} as const;

/** Millimetres per typographic point. */
const PT = 25.4 / 72;
/** Space between lines of a paragraph, as a factor of the font size. */
const LEADING = 1.35;

export interface TextStyle {
  /** Font size in points. */
  size: number;
  color: Rgb;
  bold?: boolean | undefined;
  italic?: boolean | undefined;
  align?: 'left' | 'center' | 'right' | undefined;
  baseline?: 'alphabetic' | 'middle' | 'top' | undefined;
  /** Letter spacing in mm, for small headings in capitals. */
  spacing?: number | undefined;
}

function applyFont(doc: jsPDF, style: TextStyle): void {
  const bold = style.bold === true;
  const italic = style.italic === true;
  const variant = bold ? (italic ? 'bolditalic' : 'bold') : italic ? 'italic' : 'normal';
  doc.setFont('helvetica', variant);
  doc.setFontSize(style.size);
  doc.setTextColor(...style.color);
}

/** The height of one line of text in this style, with its leading, in mm. */
export function lineHeight(style: Pick<TextStyle, 'size'>): number {
  return style.size * PT * LEADING;
}

/** Width of a text in millimetres. */
export function measure(doc: jsPDF, value: string, style: TextStyle): number {
  applyFont(doc, style);
  const text = pdfText(value);
  const spacing = (style.spacing ?? 0) * Math.max(0, text.length - 1);
  return doc.getTextWidth(text) + spacing;
}

/** Text shortened with «…» until it fits `width` millimetres. */
export function fit(doc: jsPDF, value: string, width: number, style: TextStyle): string {
  const text = pdfText(value);
  // A hair of slack: a width computed as `measure + padding - padding` is not always `measure`.
  const limit = width + 0.01;
  if (measure(doc, text, style) <= limit) {
    return text;
  }
  let short = text;
  while (short.length > 1 && measure(doc, `${short}…`, style) > limit) {
    short = short.slice(0, -1);
  }
  return `${short.trimEnd()}…`;
}

/** One line of text at `x`/`y`; with `width` it is shortened with «…» to fit. */
export function write(
  doc: jsPDF,
  value: string,
  x: number,
  y: number,
  style: TextStyle,
  width?: number,
): void {
  const text = width === undefined ? pdfText(value) : fit(doc, value, width, style);
  applyFont(doc, style);
  doc.text(text, x, y, {
    align: style.align ?? 'left',
    baseline: style.baseline ?? 'alphabetic',
    ...(style.spacing === undefined ? {} : { charSpace: style.spacing }),
  });
}

/**
 * The lines of a text that wraps at `width` mm. Line breaks the person typed stay; a word longer
 * than the line is broken.
 */
export function wrap(doc: jsPDF, value: string, width: number, style: TextStyle): string[] {
  applyFont(doc, style);
  return pdfText(value)
    .split('\n')
    .flatMap((part) => {
      if (part.trim() === '') {
        return [''];
      }
      const lines: unknown = doc.splitTextToSize(part, width);
      return Array.isArray(lines) ? lines.map((line) => String(line)) : [part];
    });
}

/** How far down the current page the content has come, across pages. */
export interface Flow {
  readonly ctx: PdfContext;
  /** Where the next block starts, in mm from the top of the page. */
  y: number;
  /** Drawn at the top of every page after the first, before the content continues (a repeated header). */
  onNewPage?: (() => void) | undefined;
}

export function startFlow(ctx: PdfContext, y: number = TOP): Flow {
  return { ctx, y };
}

/** Starts a new page and moves to its top. */
export function newPage(flow: Flow): void {
  flow.ctx.doc.addPage('a4', 'portrait');
  flow.y = TOP;
  flow.onNewPage?.();
}

/** Makes room for `height` mm: a new page when it does not fit. True if a page began. */
export function room(flow: Flow, height: number): boolean {
  if (flow.y + height <= BOTTOM || flow.y <= TOP) {
    return false;
  }
  newPage(flow);
  return true;
}

/** The height of a wrapped text, in mm. */
export function textHeight(doc: jsPDF, value: string, width: number, style: TextStyle): number {
  return wrap(doc, value, width, style).length * lineHeight(style);
}

/**
 * A text that wraps, line by line down the page and onto the next. `x` and `width` default to
 * the margins; `after` is the space below it.
 */
export function paragraph(
  flow: Flow,
  value: string,
  style: TextStyle,
  options: { x?: number; width?: number; after?: number } = {},
): void {
  const x = options.x ?? PAGE.margin;
  const width = options.width ?? PAGE.width - PAGE.margin - x;
  const height = lineHeight(style);
  for (const line of wrap(flow.ctx.doc, value, width, style)) {
    room(flow, height);
    write(flow.ctx.doc, line, x, flow.y, { ...style, baseline: 'top' });
    flow.y += height;
  }
  flow.y += options.after ?? 0;
}

/** A horizontal line across the content width (or from `from` to `to`). */
export function rule(
  doc: jsPDF,
  y: number,
  options: { color: Rgb; width?: number; from?: number; to?: number },
): void {
  doc.setDrawColor(...options.color);
  doc.setLineWidth(options.width ?? 0.2);
  doc.line(options.from ?? PAGE.margin, y, options.to ?? PAGE.width - PAGE.margin, y);
}

/** A filled rectangle with rounded corners: a band behind a figure or a total. Light fills only. */
export function band(
  doc: jsPDF,
  box: { x: number; y: number; width: number; height: number },
  fill: Rgb,
  radius = 2.5,
): void {
  doc.setFillColor(...fill);
  doc.roundedRect(box.x, box.y, box.width, box.height, radius, radius, 'F');
}

/** The style of body text in the colours of the document. */
export function bodyStyle(ctx: PdfContext, overrides: Partial<TextStyle> = {}): TextStyle {
  return { size: TYPE.body, color: ctx.colors.ink, ...overrides };
}

/** The style of quiet text. */
export function mutedStyle(ctx: PdfContext, overrides: Partial<TextStyle> = {}): TextStyle {
  return { size: TYPE.small, color: ctx.colors.muted, ...overrides };
}

/**
 * The head of the first page: a small heading in capitals (the kind of paper), the title, an
 * optional line below, and a rule in the colour of the edition.
 */
export function titleBlock(
  flow: Flow,
  block: { kicker?: string | undefined; title: string; subtitle?: string | undefined },
): void {
  const { colors } = flow.ctx;
  const kicker: TextStyle = { size: 9, color: colors.accentStrong, bold: true, spacing: 0.5 };
  if (block.kicker !== undefined && block.kicker !== '') {
    write(flow.ctx.doc, block.kicker.toLocaleUpperCase('de-CH'), PAGE.margin, flow.y, {
      ...kicker,
      baseline: 'top',
    });
    flow.y += lineHeight(kicker) + 1.5;
  }
  paragraph(flow, block.title, { size: TYPE.title, color: colors.ink, bold: true });
  if (block.subtitle !== undefined) {
    flow.y += 0.5;
    paragraph(flow, block.subtitle, { size: TYPE.subtitle, color: colors.accentStrong });
  }
  flow.y += 3;
  rule(flow.ctx.doc, flow.y, { color: colors.accentStrong, width: 0.5 });
  flow.y += 7;
}

/** A small heading in capitals and the colour of the edition, kept together with what follows (`keep` mm). */
export function heading(flow: Flow, value: string, keep = 12): void {
  const style: TextStyle = {
    size: TYPE.heading,
    color: flow.ctx.colors.accentStrong,
    bold: true,
    spacing: 0.45,
  };
  room(flow, lineHeight(style) + keep);
  write(flow.ctx.doc, value.toLocaleUpperCase('de-CH'), PAGE.margin, flow.y, {
    ...style,
    baseline: 'top',
  });
  flow.y += lineHeight(style) + 1.5;
}

export interface TableColumn<Row> {
  header: string;
  /** Share of the content width; the widths are weights. */
  width: number;
  align?: 'left' | 'right' | undefined;
  bold?: boolean | undefined;
  text: (row: Row) => string;
}

/**
 * A table across the content width: a head row in bold, the rows below with a hairline between
 * them. Cells wrap in their column; a row does not split across pages unless it is taller than a
 * page (then it runs line by line), and the head row repeats at the top of every page the table
 * continues on.
 */
export function table<Row>(
  flow: Flow,
  columns: readonly TableColumn<Row>[],
  rows: readonly Row[],
  options: { size?: number } = {},
): void {
  const { doc, colors } = flow.ctx;
  const size = options.size ?? TYPE.table;
  const gap = 3;
  const padding = 1.6;
  const total = columns.reduce((sum, column) => sum + column.width, 0) || 1;
  const last = columns.length - 1;
  let at: number = PAGE.margin;
  // Each cell keeps half the gap to its neighbours; the outer edges sit on the margins.
  const cells = columns.map((column, index) => {
    const width = (column.width / total) * CONTENT_WIDTH;
    const left = index === 0 ? at : at + gap / 2;
    const right = index === last ? at + width : at + width - gap / 2;
    at += width;
    const style: TextStyle = { size, color: colors.ink, bold: column.bold };
    return { column, left, right, style };
  });
  const headStyle: TextStyle = { size: size - 1, color: colors.muted, bold: true };
  const layout = (texts: readonly string[], head: boolean) => {
    const lines = cells.map((cell, index) =>
      wrap(doc, texts[index] ?? '', cell.right - cell.left, head ? headStyle : cell.style),
    );
    const step = lineHeight(head ? headStyle : { size });
    const count = Math.max(1, ...lines.map((cell) => cell.length));
    return { lines, step, head, height: count * step + 2 * padding };
  };
  type Laid = ReturnType<typeof layout>;
  const drawLine = (row: Laid, line: number, y: number) => {
    cells.forEach((cell, index) => {
      const right = cell.column.align === 'right';
      const text = row.lines[index]?.[line];
      if (text !== undefined) {
        write(doc, text, right ? cell.right : cell.left, y, {
          ...(row.head ? headStyle : cell.style),
          align: right ? 'right' : 'left',
          baseline: 'top',
        });
      }
    });
  };
  const draw = (row: Laid) => {
    const count = Math.max(1, ...row.lines.map((cell) => cell.length));
    for (let line = 0; line < count; line += 1) {
      drawLine(row, line, flow.y + padding + line * row.step);
    }
    flow.y += row.height;
    rule(doc, flow.y, { color: row.head ? colors.lineStrong : colors.line });
  };
  const head = layout(
    cells.map((cell) => cell.column.header),
    true,
  );
  const body = rows.map((row) =>
    layout(
      cells.map((cell) => cell.column.text(row)),
      false,
    ),
  );
  // A row taller than a page is drawn line by line; the head repeats on each page it continues on.
  const drawTall = (row: Laid) => {
    const count = Math.max(1, ...row.lines.map((cell) => cell.length));
    flow.y += padding;
    for (let line = 0; line < count; line += 1) {
      if (room(flow, row.step)) {
        draw(head);
        flow.y += padding;
      }
      drawLine(row, line, flow.y);
      flow.y += row.step;
    }
    flow.y += padding;
    rule(doc, flow.y, { color: colors.line });
  };
  // Room for the head and the first line of the first row at least: never the head alone.
  const first = body[0];
  room(
    flow,
    head.height + (first === undefined ? 0 : Math.min(first.height, first.step + 2 * padding)),
  );
  draw(head);
  // What a page holds under the head, less the quiet title line of a continued page.
  const page = BOTTOM - TOP - head.height - 8;
  for (const row of body) {
    if (row.height > page) {
      drawTall(row);
    } else {
      if (room(flow, row.height)) {
        draw(head);
      }
      draw(row);
    }
  }
}

/** Money as the document prints it: through the core, «CHF 4’820.00», never a float. */
export function money(ctx: PdfContext, amount: Rappen, options: { symbol?: boolean } = {}): string {
  return formatMoney(amount, ctx.currency, { currency: options.symbol ?? true });
}

/** A calendar day as the document prints it: «28.11.2026». */
export function day(date: LocalDate): string {
  return formatSwissDate(date);
}

/**
 * The footer of every page: a hairline, the label of the paper and the day it was printed (a
 * Swiss calendar day), and the page number «Seite 1 von 3». Call it once, after the last page.
 */
export function footers(ctx: PdfContext, footer: { label: string; printedOn: LocalDate }): void {
  const { doc, colors, texts } = ctx;
  const pages = doc.getNumberOfPages();
  const style: TextStyle = { size: TYPE.footer, color: colors.muted };
  const left = `${footer.label} · ${texts.printedOn(day(footer.printedOn))}`;
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page);
    rule(doc, FOOTER, { color: colors.line });
    write(doc, left, PAGE.margin, FOOTER + 5, style, CONTENT_WIDTH * 0.7);
    write(doc, texts.page(page, pages), PAGE.width - PAGE.margin, FOOTER + 5, {
      ...style,
      align: 'right',
    });
  }
}
