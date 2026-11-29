/**
 * The catalogue of `muster` in de-CH (`@onestrand/i18n`, rules 8 and 9): a name and a sentence
 * for its module and function, the name of its option, kind and device mode, the text of its
 * question and answers, a name and a sentence for its delicate right (`registerTexts` asks for
 * exactly these, under the ids of the registers), and the texts of its screens under `nav`,
 * `capture` and `screens` (ids of the industry, as the conformity check asks). Every sentence speaks to one person with «du». The entries a person
 * writes are typed data and never stand here.
 */
export const musterMessages = {
  modules: {
    'muster.journal': {
      name: 'Journal',
      summary: 'Kurze Einträge zu dem, was an einem Tag im Betrieb geschah.',
    },
  },
  features: {
    'muster.entries': {
      name: 'Einträge',
      summary: 'Du hältst in wenigen Worten fest, was an einem Tag geschah.',
    },
  },
  options: {
    'muster.entries': { newestFirst: 'Neueste Einträge zuerst' },
  },
  kinds: {
    'muster.standard': 'Musterbetrieb',
  },
  questions: {
    'muster.keeps_journal': {
      text: 'Führst du im Betrieb ein Journal?',
      answers: { yes: 'Ja', no: 'Nein' },
    },
  },
  deviceModes: {
    'muster.capture': 'Nur erfassen',
  },
  rights: {
    'muster.journal_read': {
      name: 'Journal einsehen',
      summary: 'Du siehst alle Einträge im Journal, auch die von anderen Personen.',
    },
  },
  nav: {
    'muster.entries': 'Journal',
  },
  capture: {
    'muster.entry': 'Eintrag erfassen',
  },
  screens: {
    'muster.list': {
      title: 'Journal',
      subtitle: 'Was im Betrieb an einem Tag geschah.',
      add: 'Eintrag erfassen',
      emptyTitle: 'Noch kein Eintrag',
      emptyText: 'Halte in wenigen Worten fest, was an einem Tag geschah.',
      loading: 'Das Journal wird gelesen.',
      noRight: 'Das ganze Journal siehst du nur mit dem Recht «Journal einsehen».',
      failed: 'Das Journal lässt sich nicht lesen.',
      open: 'Eintrag öffnen',
    },
    'muster.form': {
      title: 'Eintrag erfassen',
      back: 'Journal',
      day: 'Tag',
      what: 'Was geschah',
      whatHint: 'In wenigen Worten, bis 200 Zeichen.',
      save: 'Eintrag speichern',
      saved: 'Der Eintrag ist gespeichert.',
      missing: 'Schreib, was geschah.',
    },
    'muster.detail': {
      back: 'Journal',
      title: 'Eintrag',
      day: 'Tag',
      gone: 'Diesen Eintrag gibt es nicht mehr.',
      document: 'Nachweis ansehen',
    },
    'muster.today': {
      title: 'Journal heute',
      empty: 'Heute steht noch nichts im Journal.',
      hidden: 'Das Journal siehst du mit dem Recht «Journal einsehen».',
    },
    'muster.section': {
      title: 'Journal',
      hint: 'Halte fest, was heute im Betrieb geschah.',
      add: 'Eintrag erfassen',
    },
    'muster.document': {
      kind: 'Nachweis',
      title: 'Eintragsnachweis',
      fileName: 'eintragsnachweis.pdf',
      description: 'Eintrag im Journal',
      note: 'Dieser Nachweis hält einen Eintrag des Journals fest. Er nennt keinen Betrag.',
    },
  },
};

export type MusterMessages = typeof musterMessages;
