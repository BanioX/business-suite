import { localDate, rappen } from '@onestrand/core';
import { describe, expect, it } from 'vitest';
import {
  buildOverviewPdf,
  buildStripsPdf,
  FOOTER,
  type OverviewDocument,
  type StripsDocument,
} from '../src/index';
import { solidPng, theme } from './fixtures';
import { readPdf } from './read-pdf';

const base = { printedOn: localDate('2026-11-28'), theme };

describe('the style «Übersicht»', () => {
  const overview: OverviewDocument = {
    ...base,
    title: 'Wochenbericht',
    kicker: 'Übersicht',
    subtitle: 'Woche 48',
    sections: [
      {
        heading: 'Kennzahlen',
        figures: [
          { label: 'Umsatz', value: { money: rappen(1234500) }, note: 'diese Woche' },
          { label: 'Offene Posten', value: '7' },
          { label: 'Letzte Rechnung', value: { date: localDate('2026-11-27') } },
          { label: 'Ohne Preis', value: { money: null } },
          { label: 'Fünfte Zahl', value: '5' },
        ],
      },
      {
        heading: 'Aufträge',
        list: {
          columns: [
            { header: 'Kundschaft', width: 3 },
            { header: 'Betrag', width: 1, align: 'right' },
          ],
          rows: [
            ['Beispiel AG', { money: rappen(80000) }],
            ['Test GmbH', { money: null }],
          ],
        },
      },
      { heading: 'Leer', list: { columns: [{ header: 'Name', width: 1 }], rows: [] } },
    ],
  };

  it('holds the key figures, the list and the page number', () => {
    const read = readPdf(buildOverviewPdf(overview).bytes);
    expect(read.pages).toBe(1);
    expect(read.lines).toContain('Wochenbericht');
    expect(read.lines).toContain('CHF 12’345.00');
    expect(read.lines).toContain('27.11.2026');
    expect(read.lines).toContain('Fünfte Zahl');
    expect(read.lines).toContain('CHF 800.00');
    expect(read.lines).toContain('Preis fehlt');
    expect(read.lines).toContain('Seite 1 von 1');
  });

  it('says that a list is empty instead of leaving a gap', () => {
    expect(readPdf(buildOverviewPdf(overview).bytes).lines).toContain('Keine Einträge.');
  });

  it('puts a letterhead with a logo on the first page when asked', () => {
    const read = readPdf(
      buildOverviewPdf({
        ...overview,
        letterhead: { name: 'Muster Betrieb', logo: solidPng(80, 80) },
      }).bytes,
    );
    expect(read.images).toHaveLength(1);
    expect(read.lines[0]).toBe('Muster Betrieb');
  });

  it('breaks a long list onto further pages and repeats the head row on each', () => {
    const rows = Array.from(
      { length: 70 },
      (_, index) => [`Zeile ${index + 1}`, { money: rappen(index * 100) }] as const,
    );
    const read = readPdf(
      buildOverviewPdf({
        ...overview,
        sections: [
          { heading: 'Lang', list: { columns: overview.sections[1]?.list?.columns ?? [], rows } },
        ],
      }).bytes,
    );
    expect(read.pages).toBeGreaterThan(1);
    expect(
      read.perPage.every((lines) => lines.filter((line) => line === 'Kundschaft').length === 1),
    ).toBe(true);
    // A quiet title line leads every page after the first.
    expect(read.perPage[1]?.[0]).toBe('Wochenbericht');
  });
});

describe('the style «Streifen»', () => {
  const strips: StripsDocument = {
    ...base,
    title: 'Tagesblatt',
    kicker: 'Streifen',
    subtitle: 'Samstag, 28.11.2026',
    groups: [
      {
        heading: 'Vormittag',
        strips: [
          {
            title: 'Treppenhaus Testgasse 3',
            lines: ['Schlüssel im Büro', 'Zwei Personen'],
            aside: '07:30',
          },
          { title: 'Büro Beispielweg 1', aside: { money: rappen(12000) }, tone: 'warn' },
        ],
      },
    ],
  };

  it('prints one strip per row with its lines and its value at the right', () => {
    const read = readPdf(buildStripsPdf(strips).bytes);
    expect(read.lines).toContain('Treppenhaus Testgasse 3');
    expect(read.lines).toContain('Schlüssel im Büro');
    expect(read.lines).toContain('07:30');
    expect(read.lines).toContain('CHF 120.00');
    expect(read.lines).toContain('VORMITTAG');
  });

  it('says so for a sheet without strips', () => {
    expect(readPdf(buildStripsPdf({ ...strips, groups: [] }).bytes).lines).toContain(
      'Keine Einträge.',
    );
  });

  it('keeps a strip whole: it moves to the next page rather than splitting', () => {
    const many = Array.from({ length: 40 }, (_, index) => ({
      title: `Einsatz ${index + 1}`,
      lines: ['Erste Zeile', 'Zweite Zeile'],
    }));
    const read = readPdf(buildStripsPdf({ ...strips, groups: [{ strips: many }] }).bytes);
    expect(read.pages).toBeGreaterThan(1);
    for (const lines of read.perPage) {
      const titles = lines.filter((line) => line.startsWith('Einsatz '));
      const firsts = lines.filter((line) => line === 'Erste Zeile');
      expect(firsts).toHaveLength(titles.length);
    }
    expect(read.lines.filter((line) => line.startsWith('Einsatz '))).toHaveLength(40);
  });

  it('runs a strip taller than a page onto the next page, every line above the footer', () => {
    const lines = Array.from({ length: 120 }, (_, index) => `Zeile ${index + 1}`);
    const read = readPdf(
      buildStripsPdf({
        ...strips,
        groups: [{ strips: [{ title: 'Grosser Einsatz', lines, aside: '07:30' }] }],
      }).bytes,
    );
    expect(read.pages).toBeGreaterThan(1);
    expect(read.lines.filter((line) => line.startsWith('Zeile '))).toHaveLength(120);
    expect(read.lines.filter((line) => line === '07:30')).toHaveLength(1);
    for (const page of read.placed) {
      for (const item of page.filter((entry) => entry.text.startsWith('Zeile '))) {
        expect(item.y).toBeLessThan(FOOTER);
      }
    }
  });
});
