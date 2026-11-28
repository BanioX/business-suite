import { localDate, rappen } from '@onestrand/core';
import {
  buildFormPdf,
  buildOverviewPdf,
  buildStripsPdf,
  type FormDocument,
  type OverviewDocument,
  type StripsDocument,
} from '../src/index';
import { galleryTheme } from './theme';

const base = { printedOn: localDate('2026-11-28'), theme: galleryTheme };

/** A logo drawn on the device: a navy square with a light bar, so no file is needed. */
export async function sampleLogo(): Promise<Uint8Array | undefined> {
  const canvas = document.createElement('canvas');
  canvas.width = 480;
  canvas.height = 160;
  const context = canvas.getContext('2d');
  if (context === null) {
    return undefined;
  }
  context.fillStyle = '#061633';
  context.fillRect(0, 0, 480, 160);
  context.fillStyle = '#8dbdff';
  context.fillRect(24, 24, 112, 112);
  context.fillStyle = '#ffffff';
  context.fillRect(168, 56, 288, 12);
  context.fillRect(168, 92, 200, 12);
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, 'image/png');
  });
  return blob === null ? undefined : new Uint8Array(await blob.arrayBuffer());
}

export function overviewSample(logo: Uint8Array | undefined): OverviewDocument {
  return {
    ...base,
    title: 'Wochenbericht',
    kicker: 'Übersicht',
    subtitle: 'Kalenderwoche 48, 23.11.2026 bis 29.11.2026',
    letterhead: { name: 'Muster Betrieb AG', lines: ['Beispielweg 1, 8000 Zürich'], logo },
    sections: [
      {
        heading: 'Kennzahlen',
        figures: [
          { label: 'Umsatz', value: { money: rappen(1234500) }, note: 'diese Woche' },
          { label: 'Offene Rechnungen', value: { money: rappen(482000) }, note: '7 Stück' },
          { label: 'Einsätze', value: '38' },
          { label: 'Letzte Rechnung', value: { date: localDate('2026-11-27') } },
        ],
      },
      {
        heading: 'Offene Rechnungen',
        list: {
          columns: [
            { header: 'Kundschaft', width: 5 },
            { header: 'Nummer', width: 3 },
            { header: 'Fällig am', width: 3 },
            { header: 'Betrag', width: 3, align: 'right', bold: true },
          ],
          rows: [
            [
              'Beispiel Verwaltung',
              'R-2026-101',
              { date: localDate('2026-12-05') },
              { money: rappen(220000) },
            ],
            [
              'Test Immobilien GmbH',
              'R-2026-102',
              { date: localDate('2026-12-12') },
              { money: rappen(162000) },
            ],
            [
              'Muster Praxis',
              'R-2026-103',
              { date: localDate('2026-12-18') },
              { money: rappen(100000) },
            ],
            ['Probe Hotel', 'R-2026-104', { date: localDate('2026-12-20') }, { money: null }],
          ],
        },
      },
    ],
  };
}

export function stripsSample(logo: Uint8Array | undefined): StripsDocument {
  return {
    ...base,
    title: 'Tagesblatt',
    kicker: 'Streifen',
    subtitle: 'Montag, 30.11.2026',
    letterhead: { name: 'Muster Betrieb AG', lines: ['Beispielweg 1, 8000 Zürich'], logo },
    groups: [
      {
        heading: 'Vormittag',
        strips: [
          {
            title: 'Treppenhaus Testgasse 3',
            lines: ['Schlüssel im Büro abholen', 'Zwei Personen'],
            aside: '07:30',
          },
          { title: 'Praxis Beispielweg 12', lines: ['Böden und Fenster'], aside: '09:30' },
          {
            title: 'Büro Probestrasse 8',
            lines: ['Teppich nass reinigen'],
            aside: '11:00',
            tone: 'warn',
          },
        ],
      },
      {
        heading: 'Nachmittag',
        strips: [
          {
            title: 'Wohnung Muster 4, Endreinigung',
            lines: ['Abgabe um 17:00', 'Fenster innen und aussen'],
            aside: '13:30',
            tone: 'bad',
          },
          { title: 'Treppenhaus Beispielweg 20', aside: '16:00', tone: 'ok' },
        ],
      },
    ],
  };
}

export function formSample(logo: Uint8Array | undefined, signed: boolean): FormDocument {
  return {
    ...base,
    title: 'Offerte',
    kind: 'Offerte',
    number: 'O-2026-014',
    address: 'du',
    date: localDate('2026-11-28'),
    dueOn: localDate('2026-12-28'),
    dueAs: 'validity',
    letterhead: {
      name: 'Muster Betrieb AG',
      lines: ['Beispielweg 1, 8000 Zürich', '044 000 00 00, info@beispiel.example'],
      logo,
    },
    recipient: ['Beispiel Verwaltung', 'Frau Muster', 'Testgasse 3', '3000 Bern'],
    positions: [
      {
        description: 'Unterhaltsreinigung',
        detail: 'Treppenhaus und Eingang, wöchentlich',
        quantity: '12 h',
        unitPrice: rappen(6500),
        amount: rappen(78000),
      },
      {
        description: 'Fensterreinigung',
        detail: 'Innen und aussen, 24 Fenster',
        quantity: '1',
        unitPrice: rappen(404000),
        amount: rappen(404000),
      },
      { description: 'Anfahrt', quantity: '4', unitPrice: rappen(2000), amount: rappen(8000) },
    ],
    adjustments: [{ label: 'Rabatt Neukundschaft', amount: rappen(-20000) }],
    notes: 'Die Offerte gilt 30 Tage. Preise ohne Mehrwertsteuer. Termine nach Absprache.',
    signatures: [
      signed
        ? {
            method: 'typed',
            signer: 'Frau Muster',
            signedAt: '2026-11-28T13:05:00.000Z',
            documentChecksum: '3f3b5f2e0a9f0c4ad7d5f8cbd1d0e5e3b5b1f6a7c0b2d4e6f8a1c3e5b7d9f0a2',
          }
        : null,
    ],
  };
}

export { buildFormPdf, buildOverviewPdf, buildStripsPdf };
