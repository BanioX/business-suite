import { useMemo } from 'react';
import { businessContract } from '@onestrand/business';
import type { LocalDate } from '@onestrand/core';
import { useShellConfig } from './config';
import { useQuery, useToday } from './hooks';
import type { PaletteSource } from './theme-source';

/** The head of a letter as `@onestrand/pdf` takes it, without a logo (TD-154). */
export interface DocumentLetterhead {
  readonly name: string;
  readonly lines: readonly string[];
}

/** What every document of an industry needs from the edition and the business. */
export interface DocumentBase {
  readonly theme: PaletteSource;
  readonly printedOn: LocalDate;
  /** `undefined` while the business is read: build no document before it is there. */
  readonly letterhead: DocumentLetterhead | undefined;
}

/**
 * The theme of the edition, today, and the letterhead of the business, from its details (the
 * letterhead the person entered, else the name of the business). An industry builds its
 * documents with this and never reads the business itself.
 */
export function useDocumentBase(): DocumentBase {
  const { theme } = useShellConfig();
  const printedOn = useToday();
  const data = useQuery(businessContract['business.get'], {});
  return useMemo(() => {
    if (data === undefined) {
      return { theme, printedOn, letterhead: undefined };
    }
    const head = data.business.letterhead;
    const lines = [
      head?.street,
      [head?.postalCode, head?.city].filter(Boolean).join(' '),
      head?.phone,
      head?.email,
    ].filter((line): line is string => line !== undefined && line !== '');
    return { theme, printedOn, letterhead: { name: head?.name ?? data.business.name, lines } };
  }, [data, theme, printedOn]);
}
