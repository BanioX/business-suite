# @onestrand-industry/muster-web (W0-03, Stufe 4a)

Die Web-Hälfte der Referenz-Branche `muster`: die Seiten und der Katalog, die eine Branche braucht, damit ihre Funktion auf dem Bildschirm steht. Sie ist die Vorlage für `industries/<id>/web` jeder echten Branche und der lebende Vertragstest von `defineIndustryWeb` ([`platform/shell/api.md`](../../../platform/shell/api.md)). Die reine Hälfte, `industries/muster/core`, kennt keinen Bildschirm; diese hier kennt keinen Speicher und keine Rechte, nur die Hooks der Shell.

```ts
import { musterWeb, musterMessages } from '@onestrand-industry/muster-web';
// Ausgabe: defineEdition({ industries: [muster], texts: editionPartsOf([musterWeb]).texts, … }) und
//          <EditionShell industries={[musterWeb]} … />
```

## Was die Branche in die Steckplätze legt

| Steckplatz | Eintrag | Funktion, Stufe | Was es ist |
| --- | --- | --- | --- |
| Route | `muster/eintraege` | `muster.entries`, `view` | die Liste des Journals (`EntriesPage`), nach der Option «Neueste zuerst» |
| Route | `muster/eintraege/neu` | `muster.entries`, `operate` | das Formular zu «＋ Erfassen» (`EntryFormPage`): Tag und Text, ein Befehl `muster.entries.add` |
| Route | `muster/eintraege/:entryId` | `muster.entries`, `view` | ein Eintrag, gefunden über den Parameter der Adresse (`EntryDetailPage`); «Nachweis ansehen» öffnet das Dokument |
| Navigation | `/muster/eintraege`, `place: 'orders'` | `muster.entries`, `view` | «Journal»; im Büro an der Stelle «Aufträge», bei Mitarbeitenden unter «Ich» |
| Erfassen | `/muster/eintraege/neu` | `muster.entries`, `operate` | «Eintrag erfassen» |
| Heute (Karte) | `muster.entries.today` | `muster.entries`, `view` | «Journal heute»: die Einträge des Tages, höchstens fünf (`CardFrame`); ohne das Recht `muster.journal_read` ein ruhiger Satz statt der Zeilen |
| Abschnitt | Seite `today` | `muster.entries`, `operate` | «Journal»: ein Satz und der Weg zum Formular (`JournalSection`); die Shell legt ihn mit `PageSections` unter «Heute» |
| Dokument | `buildEntryPdf` (`src/document.ts`) | – | der «Eintragsnachweis» im Stil «Formular» von `@onestrand/pdf`, Anrede `address: 'du'` ausdrücklich (S-07 ist offen), Briefkopf aus dem Betrieb (`useDocumentBase`), ein leerer Platz zum Unterschreiben |

Jeder Eintrag nennt seine Funktion: Ein Betrieb, der `muster.entries` ausgeschaltet hat, hat weder Eintrag in der Leiste noch Karte noch Abschnitt noch Adresse; wer die Adresse tippt, sieht «Diese Seite gibt es nicht». Wer die Funktion hat, aber das Recht `muster.journal_read` nicht, sieht die Seite mit dem Satz «Das ganze Journal siehst du nur mit dem Recht …»: Das Recht prüft die Abfrage, nicht der Eintrag.

## Regeln, die du von hier mitnimmst

1. **Texte nur im Katalog** (`messages.ts`, `musterMessages`): Die Schlüssel der Register (`modules`, `features`, `options`, `kinds`, `questions`, `deviceModes`, `rights`) und die Texte der Bildschirme unter `nav`, `capture` und `screens`, **alle unter Kennungen der Branche** (`muster.list`, `muster.entries`, …); `pnpm check:industry` prüft das (Kennungen der Branche, de-CH, du, ss, keine Ausrufezeichen). Die Seiten lesen sie mit `useTexts()` aus dem Katalog der Ausgabe, damit eine andere Sprache darüberliegen kann. Was die Person tippt (der Titel eines Eintrags), steht nie im Katalog.
2. **Nur die Pakete der Liste** (`industryWebBoundaries` in `eslint.config.js`, Fälle in `tools/test/lint-boundaries.test.ts`): `@onestrand/shell`, `ui`, `pdf` (und `pdf/web`), `today`, `web-device` (und `web-device/web`), `core`, `i18n`, dazu die eigene reine Hälfte über ihren Paketnamen. Daten, Rechte und Register erreicht eine Seite nur durch die Hooks der Shell (`useQuery`, `useCommand`, `useRight`, `useCan`, `useDocumentBase`); keine andere Branche, keine Ausgabe, kein `react-dom`, kein Global des Browsers. Die Tests dürfen mehr (eine Ausgabe bauen), aber auch dort keine andere Branche.
3. **Das PDF lädt erst, wenn das erste Dokument entsteht:** `EntryDocument` ruft `import('./document')`; jsPDF liegt in einem eigenen Stück des Bündels, das die Ausgabe nur nachlädt.
4. **Farben nur als Tokens** (`bg-surface`, `text-muted`), nie eine feste Farbe; Ziele ab 44 px und Felder ab 16 px liefert das Kit.

## Tests (`test/`, Testing Library durch die Shell)

`journal.test.tsx` (Liste in der Reihenfolge der Option, Eintrag über den Parameter der Adresse und «gibt es nicht mehr», Erfassen und Auflisten, Pflichtangabe, Karte, Abschnitt, Dokument öffnet die Ansicht), `rights.test.tsx` (eine Person ohne die Funktion sieht nichts: nicht in der Leiste, nicht in «Heute», auf der getippten Adresse «gibt es nicht»; Mitarbeitende lesen die Einträge der anderen nicht), `document.test.ts` (ein PDF von einer Seite, gleiche Daten gleiche Bytes). `support.tsx` baut den Betrieb im Speicher aus der Demo der Branche (`layOutMusterDemo`) und rendert `EditionShell`.

## Was fehlt (Schulden TD-305 bis TD-309 in `docs/schulden.md`)

Das Dokument hat keinen Betrag (0 Rappen), es gibt keine Abfrage für einen einzelnen Eintrag (die Seite liest die Liste), kein Logo im Briefkopf (TD-154), und die Karte und der Abschnitt liegen beide auf «Heute», weil die Shell erst dort Abschnitte legt.
