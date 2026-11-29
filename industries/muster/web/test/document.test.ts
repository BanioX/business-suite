import { describe, expect, it } from 'vitest';
import { localDate } from '@onestrand/core';
import { neutralTheme } from '@onestrand/ui';
import { musterMessages } from '../messages';
import { buildEntryPdf, MUSTER_DOCUMENT_ADDRESS } from '../src/document';

const entry = {
  id: 'e1',
  businessId: 'b1',
  createdAt: '2026-11-28T08:00:00.000Z',
  updatedAt: '2026-11-28T08:00:00.000Z',
  on: localDate('2026-11-28'),
  title: 'Eintrag Beispiel',
} as never;

describe('the document of an entry', () => {
  const build = () =>
    buildEntryPdf({
      entry,
      texts: musterMessages.screens['muster.document'],
      letterhead: { name: 'Betrieb Muster', lines: ['Musterweg 12', '8000 Beispielstadt'] },
      theme: neutralTheme,
      printedOn: localDate('2026-11-28'),
    });

  it('is a PDF in the style Formular with one page', () => {
    const built = build();
    expect(new TextDecoder().decode(built.bytes.slice(0, 5))).toBe('%PDF-');
    expect(built.pages).toBe(1);
  });

  it('says «du» on its own, because the form has no default', () => {
    expect(MUSTER_DOCUMENT_ADDRESS).toBe('du');
  });

  it('gives the same bytes for the same data', () => {
    expect(build().bytes).toEqual(build().bytes);
  });
});
