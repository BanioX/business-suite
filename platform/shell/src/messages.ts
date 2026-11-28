/**
 * The texts of the shell in de-CH: the frame, the navigation, the sheet «Erfassen», the pages
 * that stage 3b fills, the start of the app and the pages of error. Components hold no text of
 * their own. A language other than de-CH goes through `defineTranslation(shellMessages, …)`.
 */
export const shellMessages = {
  skipToContent: 'Zum Inhalt springen',
  navLabel: 'Hauptnavigation',
  places: {
    today: 'Heute',
    orders: 'Aufträge',
    customers: 'Kundschaft',
    more: 'Mehr',
    assignments: 'Einsätze',
    hours: 'Stunden',
    me: 'Ich',
  },
  capture: {
    label: 'Erfassen',
    title: 'Erfassen',
    summary: 'Was möchtest du festhalten?',
    empty:
      'Hier gibt es im Moment nichts zu erfassen. Es ist noch keine Funktion eingeschaltet, oder dir fehlt das Recht dafür.',
    close: 'Schliessen',
  },
  settings: {
    label: 'Einstellungen',
    title: 'Einstellungen',
    business: 'Betrieb',
    features: 'Funktionen',
    team: 'Team',
    data: 'Daten',
    about: 'Über',
    licences: 'Lizenzen von Drittanbietern',
  },
  more: {
    title: 'Mehr',
    meTitle: 'Ich',
    others: 'Weiteres',
    settings: 'Einstellungen',
    empty:
      'Hier liegt noch nichts. Was nicht in die fünf Punkte unten passt, findest du künftig hier.',
  },
  today: {
    emptyTitle: 'Noch nichts für heute',
  },
  place: {
    empty: 'Hier gibt es noch nichts. Sobald eine Funktion dazu da ist, steht sie hier.',
  },
  pending: {
    title: 'Diese Seite ist noch leer',
    text: 'Sie wird mit einem späteren Schritt gefüllt. Deine Daten sind davon nicht betroffen.',
    back: 'Zurück zu Mehr',
  },
  start: {
    opening: 'Daten werden geöffnet',
    blockedTitle: 'Ein anderes Fenster hält die App offen',
    blockedText:
      'Schliesse die App in den anderen Fenstern oder Tabs, dann geht es hier weiter. Deine Daten bleiben auf diesem Gerät.',
    outdatedTitle: 'Es gibt eine neue Version',
    outdatedText:
      'Die App wurde in einem anderen Fenster erneuert. Lade neu, damit alles wieder zusammenpasst. Deine Daten bleiben auf diesem Gerät.',
    failedTitle: 'Die Daten lassen sich nicht öffnen',
    failedText:
      'Dein Gerät hat die Datenbank nicht freigegeben. Lade neu. Hilft das nicht, prüfe, ob auf dem Gerät noch Platz ist.',
    newerTitle: 'Die Daten sind neuer als diese App',
    newerText:
      'Auf diesem Gerät liegen Daten einer neueren Version. Lade neu, damit du die neue Version bekommst. Es geht nichts verloren.',
    reload: 'Neu laden',
  },
  errors: {
    notFoundTitle: 'Diese Seite gibt es nicht',
    notFoundText: 'Die Adresse führt ins Leere, oder der Eintrag wurde gelöscht.',
    home: 'Zu Heute',
    title: 'Hier ist etwas schiefgegangen',
    text: 'Deine Daten sind auf dem Gerät gesichert. Lade die Seite neu. Geht es danach nicht weiter, melde dich beim Betrieb, der dir die App gegeben hat.',
    reload: 'Neu laden',
    updating: 'Neue Version wird geladen',
    updatingText: 'Die App wurde erneuert und lädt sich einmal neu.',
    unknown: 'Das hat nicht geklappt. Versuche es noch einmal.',
  },
} as const;

export type ShellMessages = typeof shellMessages;
