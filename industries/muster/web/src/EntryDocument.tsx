import { useCallback, useMemo } from 'react';
import type { Entry } from '@onestrand-industry/muster';
import { DocumentView } from '@onestrand/pdf/web';
import { useDocumentBase } from '@onestrand/shell';
import { useTexts } from './texts';

export interface EntryDocumentProps {
  readonly entry: Entry;
  readonly open: boolean;
  readonly onClose: () => void;
}

/**
 * The document of an entry in the style «Formular» of `@onestrand/pdf`: a proof that names the
 * entry and the day, with the letterhead of the business. It carries no amount (a Formular
 * wants one per position: 0 Rappen, TD-305) and one empty place to sign on paper.
 */
export function EntryDocument({ entry, open, onClose }: EntryDocumentProps) {
  const t = useTexts()['muster.document'];
  const base = useDocumentBase();
  const { letterhead, theme, printedOn } = base;
  const buildPdf = useCallback(async () => {
    if (letterhead === undefined) {
      throw new Error('The letterhead is not read yet');
    }
    // The PDF kit (jsPDF) loads when the first document is made, not with the app.
    const { buildEntryPdf } = await import('./document');
    return buildEntryPdf({ entry, texts: t, letterhead, theme, printedOn }).toBlob();
  }, [letterhead, theme, printedOn, entry, t]);
  const pdf = useMemo(
    () => ({
      buildPdf: letterhead === undefined ? undefined : buildPdf,
      fileName: t.fileName,
      title: t.title,
    }),
    [buildPdf, letterhead, t],
  );
  return <DocumentView open={open} onClose={onClose} pdf={pdf} />;
}
