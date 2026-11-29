/**
 * The catalogue of `muster` in de-CH: a name and a sentence for its module and function, the name
 * of its option, kind and device mode, the text of its question and answers, a name and a
 * sentence for its delicate right (`registerTexts` of `@onestrand/i18n` asks for exactly these,
 * under the ids of the registers).
 *
 * Why it stands here, among the tests: the pure part of an industry holds no text (suite ADR-0004,
 * «Was eine Branche nicht darf»; architecture 3.2, rule 6). The catalogue of the industry lives in
 * its React part, `industries/muster/web/messages.ts`, with the texts of its screens; `pnpm
 * check:industry` reads it from there first. This file is the register part of it, kept as the
 * pattern `pnpm industry:new` copies (the generator copies the pure part only, debt TD-318);
 * `edition.test.ts` holds the two together, so they cannot drift apart.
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
};
