/**
 * The texts of «Heute» in de-CH: the title of a card's list, the figures, the first steps. The
 * components hold no text of their own. A language other than de-CH goes through the `texts`
 * prop of the view.
 */
export const todayMessages = {
  /** The page says what stands: no praise, no count of what is left. */
  empty: {
    title: 'Heute ist nichts offen',
    text: 'Sobald etwas zu tun ist, steht es hier.',
  },
  card: {
    all: 'Alle anzeigen',
    /** Said to a screen reader after the rows of a card that shows only the first few. */
    more: 'Es gibt weitere Einträge.',
    empty: 'Nichts offen.',
  },
  figures: {
    title: 'Wie steht es',
    /** A figure that has no value says so, in words, never zero. */
    missing: 'Fehlt noch',
    missingHint: 'Dafür fehlen noch Angaben.',
  },
  steps: {
    title: 'Erste Schritte',
    intro: 'Das richtet deinen Betrieb ein. Du kannst es jederzeit später tun.',
    dismiss: 'Ausblenden',
    details: {
      title: 'Angaben zum Betrieb ergänzen',
      text: 'Kanton, Mehrwertsteuer und Bankverbindung stehen später auf deinen Dokumenten.',
    },
    team: {
      title: 'Team ergänzen',
      text: 'Lege die Personen an, die in deinem Betrieb mitarbeiten.',
    },
    backup: {
      title: 'Daten sichern',
      text: 'Deine Daten liegen nur auf diesem Gerät. Eine Sicherung schützt sie.',
    },
  },
} as const;

export type TodayMessages = typeof todayMessages;
