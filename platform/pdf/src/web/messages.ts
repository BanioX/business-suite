/**
 * The texts of the document view, in German (Switzerland): the source of every other language.
 * «du», «ss», no exclamation mark; a problem says what is and what works. The view reads this
 * catalogue and no component holds a text of its own. Printing and sharing have their texts in
 * `@onestrand/web-device`.
 */
export const viewMessages = {
  /** Read out for the pages of the document. */
  pages: 'Seiten des Dokuments',
  page: (page: number, pages: number) => `Seite ${page} von ${pages}`,
  loading: 'Das Dokument wird vorbereitet …',
  /** The PDF could not be made or its pages could not be drawn. */
  failed:
    'Das Dokument liess sich nicht anzeigen. Tippe auf «Noch einmal». Geht es wieder nicht, schliesse die App ganz und öffne sie neu.',
  retry: 'Noch einmal',
  close: 'Schliessen',
};

export type ViewMessages = typeof viewMessages;
