import { localDate, rappen, type Rappen } from '@onestrand/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  FOOTER,
  LOGO_BOX,
  PdfError,
  buildFormPdf,
  createPdfCatalogues,
  formTotals,
  formatSwissDateTime,
  imageInfo,
  logoProblem,
  type FormDocument,
  type FormPosition,
  type PdfSignature,
} from '../src/index';
import { solidPng, theme } from './fixtures';
import { readPdf } from './read-pdf';

const letterhead = {
  name: 'Muster Reinigung AG',
  lines: ['Beispielweg 1', '8000 Zürich'],
};

function form(overrides: Partial<FormDocument> = {}): FormDocument {
  return {
    title: 'Offerte',
    kind: 'Offerte',
    number: 'O-2026-014',
    address: 'du',
    printedOn: localDate('2026-11-28'),
    date: localDate('2026-11-28'),
    dueOn: localDate('2026-12-28'),
    theme,
    letterhead,
    recipient: ['Beispiel Verwaltung', 'Testgasse 3', '3000 Bern'],
    positions: [
      {
        description: 'Unterhaltsreinigung',
        quantity: '12 h',
        unitPrice: rappen(6500),
        amount: rappen(78000),
      },
      {
        description: 'Fensterreinigung',
        detail: 'Innen und aussen',
        quantity: '1',
        unitPrice: rappen(404000),
        amount: rappen(404000),
      },
    ],
    ...overrides,
  };
}

function many(count: number): FormPosition[] {
  return Array.from({ length: count }, (_, index) => ({
    description: `Position ${index + 1}`,
    amount: rappen(1000 * (index + 1)),
  }));
}

describe('a document to a third party', () => {
  it('parses as a PDF with one page and holds the texts of the document', () => {
    const built = form();
    const pdf = buildFormPdf(built);
    const text = readPdf(pdf.bytes);
    expect(Buffer.from(pdf.bytes.subarray(0, 5)).toString('latin1')).toBe('%PDF-');
    expect(text.pages).toBe(1);
    expect(pdf.pages).toBe(1);
    expect(text.lines).toContain('Muster Reinigung AG');
    expect(text.lines).toContain('Zürich'.length > 0 ? '8000 Zürich' : '');
    expect(text.text).toContain('Offerte O-2026-014');
    expect(text.lines).toContain('Seite 1 von 1');
  });

  it('prints money with the Swiss apostrophe through the core, and dates as 28.11.2026', () => {
    const text = readPdf(buildFormPdf(form()).bytes).text;
    expect(text).toContain('CHF 4’040.00');
    expect(text).toContain('CHF 4’820.00');
    expect(text).toContain('28.11.2026');
    expect(text).toContain('28.12.2026');
    expect(text).toContain('Gedruckt am 28.11.2026');
    expect(text).not.toMatch(/CHF -?[\d’]+\.\d{3,}/);
  });

  it('computes the total from the positions and the adjustments, never takes one', () => {
    const adjustments = [{ label: 'Rabatt', amount: rappen(-20000) }];
    const text = readPdf(buildFormPdf(form({ adjustments })).bytes).text;
    expect(text).toContain('Zwischensumme');
    expect(text).toContain('CHF 4’820.00');
    expect(text).toContain('CHF -200.00');
    expect(text).toContain('CHF 4’620.00');
    expect(formTotals(form().positions, adjustments)).toEqual({ subtotal: 482000, total: 462000 });
  });

  it('says that a price is missing instead of showing a clean total', () => {
    const positions: FormPosition[] = [
      { description: 'Spezialreinigung', amount: null, unitPrice: null, quantity: '2 h' },
      { description: 'Anfahrt', amount: rappen(5000) },
    ];
    const text = readPdf(buildFormPdf(form({ positions })).bytes).text;
    expect(text).toContain('Preis fehlt');
    expect(text).toContain('Total unvollständig');
    expect(text).not.toContain('Total\n');
    expect(formTotals(positions)).toEqual({ subtotal: null, total: null });
  });

  it('says so for a document without positions', () => {
    expect(readPdf(buildFormPdf(form({ positions: [] })).bytes).text).toContain('Keine Einträge.');
  });

  it('breaks a long list onto a second page and repeats the head of the table', () => {
    const built = buildFormPdf(form({ positions: many(60) }));
    const read = readPdf(built.bytes);
    expect(read.pages).toBeGreaterThan(1);
    expect(built.pages).toBe(read.pages);
    const heads = read.perPage.map(
      (lines) => lines.filter((line) => line === 'Beschreibung').length,
    );
    expect(heads.every((count) => count === 1)).toBe(true);
    expect(read.lines).toContain(`Seite ${read.pages} von ${read.pages}`);
    expect(read.lines).toContain(`Seite 1 von ${read.pages}`);
    // Every position stands exactly once.
    for (const number of [1, 30, 60]) {
      expect(read.lines.filter((line) => line === `Position ${number}`)).toHaveLength(1);
    }
  });

  it('draws no page with a head and nothing under it', () => {
    const read = readPdf(buildFormPdf(form({ positions: many(60) })).bytes);
    for (const lines of read.perPage) {
      const rows = lines.filter((line) => /^Position \d+$/.test(line));
      expect(rows.length).toBeGreaterThan(0);
    }
  });
});

describe('the letterhead', () => {
  const logoSize = (width: number, height: number) => {
    const built = buildFormPdf(
      form({ letterhead: { ...letterhead, logo: solidPng(width, height) } }),
    );
    const [image] = readPdf(built.bytes).images;
    if (image === undefined) {
      throw new Error('no image on the page');
    }
    return image;
  };
  const mm = (points: number) => points / (72 / 25.4);

  it('scales a wide logo into its box and keeps the proportion', () => {
    const image = logoSize(400, 100);
    expect(mm(image.width)).toBeCloseTo(LOGO_BOX.width, 1);
    expect(image.width / image.height).toBeCloseTo(4, 2);
  });

  it('scales a square logo to the height of the box, never stretched', () => {
    const image = logoSize(300, 300);
    expect(mm(image.height)).toBeCloseTo(LOGO_BOX.height, 1);
    expect(image.width / image.height).toBeCloseTo(1, 2);
  });

  it('looks complete without a logo: the name and the address stand, and no image is drawn', () => {
    const read = readPdf(buildFormPdf(form()).bytes);
    expect(read.images).toHaveLength(0);
    expect(read.lines).toContain('Muster Reinigung AG');
    expect(read.lines).toContain('Beispielweg 1');
  });

  it('refuses a logo that is no image, with a code', () => {
    const bad = form({
      letterhead: { ...letterhead, logo: new TextEncoder().encode('not an image at all') },
    });
    expect(() => buildFormPdf(bad)).toThrow(PdfError);
  });

  it('keeps the logo bytes a PNG the package can read back', () => {
    expect(imageInfo(solidPng(10, 5))?.format).toBe('PNG');
  });
});

describe('the form of address', () => {
  it('speaks as the caller says, «du» or «Sie», and has no default', () => {
    const du = readPdf(buildFormPdf(form({ address: 'du', signatures: [null] })).bytes).text;
    const sie = readPdf(buildFormPdf(form({ address: 'sie', signatures: [null] })).bytes).text;
    expect(du).toContain('Danke für dein Vertrauen.');
    expect(du).toContain('Mit deiner Unterschrift bestätigst du dieses Dokument.');
    expect(sie).toContain('Danke für Ihr Vertrauen.');
    expect(sie).toContain('Mit Ihrer Unterschrift bestätigen Sie dieses Dokument.');
    expect(du).not.toContain('Ihr ');
  });

  it('is required by the type: a form without it does not compile', () => {
    // @ts-expect-error `address` has no default (S-07 is open)
    const missing: FormDocument = { ...form(), address: undefined };
    // The type is the guard; a caller without types gets a clear error and no guess.
    expect(() => buildFormPdf(missing)).toThrow(PdfError);
  });
});

describe('the document language', () => {
  it('is a parameter of the document: another language from the set, de-CH where it has gaps', () => {
    const catalogues = createPdfCatalogues({
      'fr-CH': { page: (page: number, pages: number) => `Page ${page} sur ${pages}` },
    });
    const text = readPdf(buildFormPdf(form({ language: 'fr-CH', catalogues })).bytes);
    expect(text.lines).toContain('Page 1 sur 1');
    expect(text.lines).toContain('Beschreibung');
  });

  it('falls back to de-CH for a language the set does not have', () => {
    expect(readPdf(buildFormPdf(form({ language: 'pt-BR' })).bytes).lines).toContain(
      'Seite 1 von 1',
    );
  });
});

describe('a signature on the document', () => {
  const checksum = 'ab'.repeat(32);
  const typed: PdfSignature = {
    method: 'typed',
    signer: 'Beispiel Person',
    signedAt: '2026-11-28T13:05:00.000Z',
    documentChecksum: checksum,
  };
  const drawn: PdfSignature = {
    method: 'drawn',
    signer: 'Beispiel Person',
    signedAt: '2026-11-28T13:05:00.000Z',
    documentChecksum: checksum,
    image: { bytes: solidPng(200, 60) },
  };

  it('shows the Zurich time on paper for an ISO-UTC moment in the data', () => {
    expect(formatSwissDateTime('2026-11-28T13:05:00.000Z')).toBe('28.11.2026, 14:05');
    expect(formatSwissDateTime('2026-07-01T22:30:00.000Z')).toBe('02.07.2026, 00:30');
  });

  it('prints a typed signature with the name, the word «getippt», the moment and the checksum', () => {
    const text = readPdf(buildFormPdf(form({ signatures: [typed] })).bytes).text;
    expect(text).toContain('Beispiel Person (getippt)');
    expect(text).toContain('28.11.2026, 14:05');
    expect(text).toContain(checksum.slice(0, 32));
    expect(text).toContain(checksum.slice(32));
  });

  it('draws a drawn signature as an image in its box with the same lines under it', () => {
    const read = readPdf(buildFormPdf(form({ signatures: [drawn] })).bytes);
    expect(read.images).toHaveLength(1);
    expect(read.images[0]?.width).toBeGreaterThan(0);
    expect(read.text).toContain('Name: Beispiel Person');
    expect(read.text).not.toContain('getippt');
  });

  it('keeps the proportion of a drawn signature', () => {
    const [image] = readPdf(buildFormPdf(form({ signatures: [drawn] })).bytes).images;
    expect((image?.width ?? 0) / (image?.height ?? 1)).toBeCloseTo(200 / 60, 2);
  });

  it('draws an empty place to sign on paper', () => {
    const text = readPdf(buildFormPdf(form({ signatures: [null] })).bytes).text;
    expect(text).toContain('Hier unterschreiben');
    expect(text).toContain('Noch nicht unterschrieben');
  });

  it('never splits the block across two pages', () => {
    const read = readPdf(buildFormPdf(form({ positions: many(44), signatures: [typed] })).bytes);
    const holder = read.perPage.filter((lines) =>
      lines.includes('Name: Beispiel Person (getippt)'),
    );
    expect(holder).toHaveLength(1);
    expect(holder[0]).toContain(checksum.slice(32));
    expect(holder[0]).toContain('UNTERSCHRIFT');
  });
});

describe('equal data gives equal bytes', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('lets a checksum of the shown document stay what it was', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-28T08:00:00Z'));
    const first = buildFormPdf(form()).bytes;
    // Another day on the clock: the file carries the printing day of the data, not the clock.
    vi.setSystemTime(new Date('2026-12-03T17:30:00Z'));
    const second = buildFormPdf(form()).bytes;
    expect(Buffer.from(first).equals(Buffer.from(second))).toBe(true);
    const other = buildFormPdf(form({ number: 'O-2026-015' })).bytes;
    expect(Buffer.from(first).equals(Buffer.from(other))).toBe(false);
  });

  it('carries the day of printing: another day, other bytes; the same day, the same', () => {
    const on = (day: string) =>
      Buffer.from(buildFormPdf(form({ printedOn: localDate(day) })).bytes);
    expect(on('2026-11-28').equals(on('2026-11-28'))).toBe(true);
    expect(on('2026-11-28').equals(on('2026-11-29'))).toBe(false);
  });
});

describe('money in the document', () => {
  it('prints a sum in Rappen without a float', () => {
    const amount: Rappen = rappen(1999999);
    const text = readPdf(
      buildFormPdf(form({ positions: [{ description: 'Pauschale', amount }] })).bytes,
    ).text;
    expect(text).toContain('CHF 19’999.99');
  });
});

describe('a position taller than a page', () => {
  const description = Array.from({ length: 120 }, (_, index) => `Zeile ${index + 1}`).join('\n');
  const read = () =>
    readPdf(
      buildFormPdf(
        form({
          positions: [
            { description: 'Kurz', amount: rappen(100) },
            { description, amount: rappen(5000) },
          ],
        }),
      ).bytes,
    );

  it('is drawn line by line: every line is on the paper, above the footer', () => {
    const result = read();
    expect(result.pages).toBeGreaterThan(1);
    expect(result.lines.filter((line) => line.startsWith('Zeile '))).toHaveLength(120);
    for (const page of result.placed) {
      for (const item of page.filter((entry) => entry.text.startsWith('Zeile '))) {
        expect(item.y).toBeLessThan(FOOTER);
      }
    }
  });

  it('repeats the head on each page and leaves no page with only the head', () => {
    const result = read();
    for (const lines of result.perPage) {
      expect(lines.filter((line) => line === 'Beschreibung')).toHaveLength(1);
      expect(lines.some((line) => line.startsWith('Zeile ') || line === 'Kurz')).toBe(true);
    }
  });
});

describe('adjustments without positions', () => {
  it('prints the adjustments and the total', () => {
    const text = readPdf(
      buildFormPdf(
        form({ positions: [], adjustments: [{ label: 'Pauschale', amount: rappen(25000) }] }),
      ).bytes,
    ).text;
    expect(text).toContain('Keine Einträge.');
    expect(text).toContain('Pauschale');
    expect(text).toContain('CHF 250.00');
    expect(text).toContain('Total');
  });
});

describe('the recipient', () => {
  it('wraps a line that is too long instead of cutting it with «…»', () => {
    const word = 'W'.repeat(60);
    const read = readPdf(buildFormPdf(form({ recipient: [word, '3000 Bern'] })).bytes);
    expect(read.text).not.toContain('…');
    const pieces = read.lines.filter((line) => /^W+$/.test(line));
    expect(pieces.length).toBeGreaterThan(1);
    expect(pieces.join('')).toBe(word);
  });
});

describe('what the paper says of the kind', () => {
  it('names the day an offer holds until «Gültig bis», and an invoice «Fällig am»', () => {
    const offer = readPdf(buildFormPdf(form({ dueAs: 'validity' })).bytes).text;
    expect(offer).toContain('Gültig bis');
    expect(offer).not.toContain('Fällig am');
    const invoice = readPdf(buildFormPdf(form()).bytes).text;
    expect(invoice).toContain('Fällig am');
    expect(invoice).not.toContain('Gültig bis');
  });

  it('does not repeat the kind above a title that names it, and keeps it above one that does not', () => {
    expect(readPdf(buildFormPdf(form()).bytes).lines).not.toContain('OFFERTE');
    const other = form({ title: 'Reinigung Büro', number: undefined });
    expect(readPdf(buildFormPdf(other).bytes).lines).toContain('OFFERTE');
  });
});

describe('bad input', () => {
  it('throws bad_image for a PNG with a good header and cut data', () => {
    const png = solidPng(40, 20);
    const cut = png.slice(0, 33 + 12 + 4);
    try {
      buildFormPdf(form({ letterhead: { ...letterhead, logo: cut } }));
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(PdfError);
      expect((error as PdfError).code).toBe('bad_image');
    }
  });

  it('throws bad_input for a signature moment that is no date', () => {
    expect(() => formatSwissDateTime('gestern')).toThrow(PdfError);
    try {
      buildFormPdf(
        form({
          signatures: [
            {
              method: 'typed',
              signer: 'Beispiel Person',
              signedAt: 'gestern',
              documentChecksum: 'a'.repeat(64),
            },
          ],
        }),
      );
      expect.unreachable();
    } catch (error) {
      expect((error as PdfError).code).toBe('bad_input');
    }
  });

  it.each([
    [4000, 1],
    [1, 3000],
  ])('refuses a logo of %i × %i px, and the edition can ask first', (width, height) => {
    expect(logoProblem({ width, height })).toBe('proportion');
    try {
      buildFormPdf(form({ letterhead: { ...letterhead, logo: solidPng(width, height) } }));
      expect.unreachable();
    } catch (error) {
      expect((error as PdfError).code).toBe('bad_image');
    }
    expect(logoProblem({ width: 400, height: 100 })).toBeNull();
    expect(logoProblem({ width: 2000, height: 100 })).toBeNull();
  });
});
