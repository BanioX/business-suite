import { sumRappen, type LocalDate, type Rappen } from '@onestrand/core';
import { createContext, pdfBlob, pdfBytes } from '../create';
import { PdfError } from '../errors';
import {
  CONTENT_WIDTH,
  PAGE,
  TYPE,
  band,
  bodyStyle,
  day,
  footers,
  heading,
  lineHeight,
  money,
  mutedStyle,
  paragraph,
  room,
  startFlow,
  table,
  titleBlock,
  wrap,
  write,
  type Flow,
  type TableColumn,
} from '../kit';
import { drawLetterhead, type Letterhead } from '../letterhead';
import type { Address } from '../messages';
import { drawSignature, type PdfSignature } from '../signature';
import { continuedFlow, type BuiltPdf, type PdfDocumentBase } from './common';

/** One position of a document: a service or an item with its amount. */
export interface FormPosition {
  readonly description: string;
  /** A second line under the description in quiet text. */
  readonly detail?: string | undefined;
  /** The quantity as the person reads it («3.5 h», «12 m²»), already formatted. */
  readonly quantity?: string | undefined;
  /** Price of one unit in Rappen; `null` when it is missing. */
  readonly unitPrice?: Rappen | null | undefined;
  /** The amount of the position in Rappen; `null` when the price is missing. */
  readonly amount: Rappen | null;
}

/** An amount that changes the total: a discount (negative), a surcharge, a tax line given by the caller. */
export interface FormAdjustment {
  readonly label: string;
  readonly amount: Rappen;
}

/**
 * The style «Formular»: a document to a third party (quote, invoice, report) with the letterhead
 * of the business, positions, total, notes and places for signatures.
 *
 * `address` has no default: whether such a document says «du» or «Sie» is open (S-07), so the
 * caller names it each time.
 */
export interface FormDocument extends PdfDocumentBase {
  /** «du» or «Sie» (`'sie'`): the form of address of the sentences that speak to the reader. */
  readonly address: Address;
  /** The kind of paper as the caller names it (from its own catalogue): «Offerte», «Rechnung», «Rapport». */
  readonly kind: string;
  readonly letterhead: Letterhead;
  readonly number?: string | undefined;
  readonly date: LocalDate;
  /** The second day: the day to pay by, or (with `dueAs: 'validity'`) the day an offer holds until. */
  readonly dueOn?: LocalDate | undefined;
  /** What `dueOn` means: `'payment'` («Fällig am», the default, for an invoice) or `'validity'` («Gültig bis», for an offer). */
  readonly dueAs?: 'payment' | 'validity' | undefined;
  /** Name and address of the recipient, one line each. */
  readonly recipient?: readonly string[] | undefined;
  readonly positions: readonly FormPosition[];
  readonly adjustments?: readonly FormAdjustment[] | undefined;
  readonly notes?: string | undefined;
  /** Places for signatures: a signature, or `null` for an empty place to sign on paper. */
  readonly signatures?: readonly (PdfSignature | null)[] | undefined;
}

function drawFacts(flow: Flow, document: FormDocument): void {
  const { doc, texts } = flow.ctx;
  const t = texts.form;
  const label = mutedStyle(flow.ctx);
  const value = bodyStyle(flow.ctx);
  const top = flow.y;
  const half = CONTENT_WIDTH / 2;
  // Left: the recipient.
  let left = top;
  if (document.recipient !== undefined && document.recipient.length > 0) {
    write(doc, t.to, PAGE.margin, left, { ...label, baseline: 'top' });
    left += lineHeight(label);
    for (const line of document.recipient) {
      for (const part of wrap(doc, line, half - 4, value)) {
        write(doc, part, PAGE.margin, left, { ...value, baseline: 'top' });
        left += lineHeight(value);
      }
    }
  }
  // Right: number and days.
  let right = top;
  const facts: [string, string][] = [];
  if (document.number !== undefined) {
    facts.push([t.number, document.number]);
  }
  facts.push([t.date, day(document.date)]);
  if (document.dueOn !== undefined) {
    facts.push([document.dueAs === 'validity' ? t.validUntil : t.dueOn, day(document.dueOn)]);
  }
  for (const [name, text] of facts) {
    write(doc, name, PAGE.margin + half, right, { ...label, baseline: 'top' });
    write(doc, text, PAGE.width - PAGE.margin, right, {
      ...value,
      align: 'right',
      baseline: 'top',
    });
    right += lineHeight(value);
  }
  flow.y = Math.max(left, right) + 6;
}

interface Totals {
  /** The sum of the positions, or null while a price is missing. */
  readonly subtotal: Rappen | null;
  readonly total: Rappen | null;
}

/** Computed, never stored: the sum of the amounts through the core. `null` while a price is missing. */
export function formTotals(
  positions: readonly Pick<FormPosition, 'amount'>[],
  adjustments: readonly FormAdjustment[] = [],
): Totals {
  const amounts = positions.map((position) => position.amount);
  if (amounts.some((amount) => amount === null)) {
    return { subtotal: null, total: null };
  }
  const subtotal = sumRappen(amounts.filter((amount): amount is Rappen => amount !== null));
  const total = sumRappen([subtotal, ...adjustments.map((adjustment) => adjustment.amount)]);
  return { subtotal, total };
}

function drawTotals(flow: Flow, document: FormDocument): void {
  const { doc, colors, texts } = flow.ctx;
  const t = texts.form;
  const adjustments = document.adjustments ?? [];
  const { subtotal, total } = formTotals(document.positions, adjustments);
  const rows: { label: string; text: string; strong: boolean }[] = [];
  if (adjustments.length > 0 && subtotal !== null) {
    rows.push({ label: t.subtotal, text: money(flow.ctx, subtotal), strong: false });
  }
  for (const adjustment of adjustments) {
    rows.push({ label: adjustment.label, text: money(flow.ctx, adjustment.amount), strong: false });
  }
  if (total !== null) {
    rows.push({ label: t.total, text: money(flow.ctx, total), strong: true });
  }
  if (document.positions.length === 0 && adjustments.length === 0) {
    return;
  }
  room(flow, rows.length * 7 + 14);
  const x = PAGE.margin + CONTENT_WIDTH * 0.45;
  const width = CONTENT_WIDTH * 0.55;
  flow.y += 3;
  for (const row of rows) {
    const style = row.strong
      ? { size: TYPE.subtitle, color: colors.ink, bold: true }
      : bodyStyle(flow.ctx);
    if (row.strong) {
      band(doc, { x, y: flow.y - 1.5, width, height: 9 }, colors.band);
    }
    write(doc, row.label, x + 3, flow.y + 1, { ...style, baseline: 'top' });
    write(doc, row.text, x + width - 3, flow.y + 1, { ...style, align: 'right', baseline: 'top' });
    flow.y += row.strong ? 11 : 7;
  }
  if (total === null) {
    paragraph(flow, texts.priceMissingTotal, { size: TYPE.small, color: colors.bad }, { x, width });
  }
}

/** Makes the PDF of a document to a third party. */
export function buildFormPdf(document: FormDocument): BuiltPdf {
  // The type already asks for it; a caller without types gets a clear error, not a guess.
  const address: string = document.address;
  if (address !== 'du' && address !== 'sie') {
    throw new PdfError(
      'bad_input',
      'A document to a third party names its form of address: «du» or «sie»',
    );
  }
  const ctx = createContext(document);
  const { texts } = ctx;
  const t = texts.form;
  const flow = startFlow(ctx);
  drawLetterhead(flow, document.letterhead);
  // The small label above the title says the kind of paper, unless the title already does.
  const named = document.title
    .toLocaleLowerCase('de-CH')
    .includes(document.kind.toLocaleLowerCase('de-CH'));
  titleBlock(flow, {
    kicker: named ? undefined : document.kind,
    title: document.number === undefined ? document.title : `${document.title} ${document.number}`,
  });
  continuedFlow(flow, document.title);
  drawFacts(flow, document);

  const withQuantity = document.positions.some((position) => position.quantity !== undefined);
  const withUnitPrice = document.positions.some((position) => position.unitPrice !== undefined);
  const priceOrMissing = (amount: Rappen | null | undefined) =>
    amount === undefined ? '' : amount === null ? texts.priceMissing : money(ctx, amount);
  const columns: TableColumn<{ position: FormPosition; index: number }>[] = [
    { header: t.columns.position, width: 7, text: (row) => String(row.index + 1) },
    {
      header: t.columns.description,
      width: 46,
      text: (row) =>
        row.position.detail === undefined
          ? row.position.description
          : `${row.position.description}\n${row.position.detail}`,
    },
    ...(withQuantity
      ? [
          {
            header: t.columns.quantity,
            width: 14,
            align: 'right' as const,
            text: (row: { position: FormPosition }) => row.position.quantity ?? '',
          },
        ]
      : []),
    ...(withUnitPrice
      ? [
          {
            header: t.columns.unitPrice,
            width: 18,
            align: 'right' as const,
            text: (row: { position: FormPosition }) => priceOrMissing(row.position.unitPrice),
          },
        ]
      : []),
    {
      header: t.columns.amount,
      width: 19,
      align: 'right',
      bold: true,
      text: (row) => priceOrMissing(row.position.amount),
    },
  ];
  if (document.positions.length === 0) {
    paragraph(flow, texts.empty, mutedStyle(ctx, { size: TYPE.body }), { after: 4 });
  } else {
    table(
      flow,
      columns,
      document.positions.map((position, index) => ({ position, index })),
    );
  }
  drawTotals(flow, document);

  if (document.notes !== undefined && document.notes.trim() !== '') {
    flow.y += 6;
    heading(flow, t.notes, 14);
    paragraph(flow, document.notes, bodyStyle(ctx), { after: 2 });
  }
  flow.y += 6;
  paragraph(flow, t.address[document.address].closing, bodyStyle(ctx), { after: 2 });

  const signatures = document.signatures ?? [];
  signatures.forEach((signature, index) => {
    drawSignature(flow, signature, {
      lead: index === 0 ? t.address[document.address].signatureLead : undefined,
    });
  });

  footers(ctx, {
    label: document.number === undefined ? document.kind : `${document.kind} ${document.number}`,
    printedOn: document.printedOn,
  });
  return { bytes: pdfBytes(ctx), pages: ctx.doc.getNumberOfPages(), toBlob: () => pdfBlob(ctx) };
}
