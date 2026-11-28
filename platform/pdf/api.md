# @onestrand/pdf (P-11)

Das PDF der Suite: drei Stile für Papier, Briefkopf mit Logo, Dokument-Sprache, Unterschrift auf dem Dokument und die Ansicht vor dem Drucken. Gezeichnet mit jsPDF (MIT) in der Standardschrift Helvetica, in den hellen Farben des Themas der Ausgabe ([S-27](../../docs/entscheide.md)); Geld und Daten nur über `@onestrand/core`.

Zwei Einstiege, zwei Schichten:

```ts
import { buildFormPdf, buildOverviewPdf, buildStripsPdf, pdfColorsOf } from '@onestrand/pdf'; // Logik, ohne React
import { DocumentView } from '@onestrand/pdf/web'; // die Ansicht vor dem Drucken
```

- `src/` ist ein reines Paket (importiert `@onestrand/core` und `@onestrand/i18n`, greift auf kein Global des Browsers). Es kennt weder das Kit noch das Gerät: Das Thema kommt als einfache Form (`PdfThemeSource`, ein `Theme` von `@onestrand/ui` passt), eine Unterschrift als einfache Form (`PdfSignature`, ein `SignatureRecord` von `@onestrand/web-device` passt).
- `src/web/` ist der React-Teil (`REACT_PARTS`): Kit, Gerät (`@onestrand/web-device/web`, mit dem Namen), Katalog. Die eine Ausnahme vom Verbot, nachzuladen, ist `src/web/render-pages.ts` (`LAZY_FILES`): nur `import('pdfjs-dist')` und sein Worker.
- `"sideEffects": false`. Das Paket hat keine neue Nebenwirkung: Drucken und Teilen gehen über `@onestrand/web-device` (SE-04 bis SE-06).

## Was das Paket exportiert

| Bereich | Exporte | Wozu |
| --- | --- | --- |
| Stile | `buildOverviewPdf` (`OverviewDocument`, `OverviewSection`, `OverviewColumn`, `Figure`), `buildStripsPdf` (`StripsDocument`, `StripGroup`, `Strip`), `buildFormPdf` (`FormDocument`, `FormPosition`, `FormAdjustment`), `formTotals`, `BuiltPdf`, `Cell`, `cellText` | «Übersicht», «Streifen», «Formular»; jede Funktion gibt `{ bytes, pages, toBlob() }` |
| Grundlage | `PdfBase`, `createContext`, `pdfBytes`, `pdfBlob`, `PdfContext` | Titel, Tag, Thema, Sprache, Währung; für einen eigenen Stil |
| Zeichnen | `PAGE`, `TOP`, `BOTTOM`, `FOOTER`, `CONTENT_WIDTH`, `TYPE`, `write`, `wrap`, `fit`, `measure`, `paragraph`, `rule`, `band`, `heading`, `titleBlock`, `table`, `footers`, `startFlow`, `room`, `newPage`, `money`, `day`, `bodyStyle`, `mutedStyle`, `lineHeight` | das Kit der ersten Ausgabe, mit neutralen Namen |
| Farben | `pdfColorsOf`, `parseHex`, `PdfColors`, `PdfThemeSource`, `Rgb` | helle Farben aus dem Thema; Papier ist immer hell |
| Briefkopf | `drawLetterhead`, `Letterhead`, `LOGO_BOX` | Name, Adresse, Logo auf der ersten Seite |
| Bilder | `imageInfo`, `logoProblem`, `MAX_LOGO_RATIO`, `fitInBox`, `imageData`, `ImageInfo` | Format und Grösse von PNG und JPEG; `logoProblem` prüft ein Logo (Seitenverhältnis höchstens 20 : 1); Einpassen ohne Strecken |
| Unterschrift | `drawSignature`, `PdfSignature`, `SIGNATURE_BOX`, `formatSwissDateTime` | gezeichnet oder getippt, mit Name, Zeit und Prüfsumme |
| Sprache | `pdfMessages`, `PdfMessages`, `Address`, `PdfLanguage`, `createPdfCatalogues`, `defaultPdfCatalogues`, `pdfTexts` | alle Texte des PDF, je Sprache des Dokuments |
| Text | `pdfText` | Text, den die Standardschrift zeichnen kann |
| Fehler | `PdfError`, `PdfErrorCode`, `PDF_ERROR_CODES` | `bad_color`, `bad_image`, `bad_input` |

Aus `@onestrand/pdf/web`: `DocumentView`, `DocumentViewProps`, `renderPdfPages`, `PageRenderer`, `viewMessages`, `ViewMessages`.

## Regeln, die du kennen musst

1. **Das Thema ist der Parameter.** Jedes Dokument nimmt `theme` (die hellen Farben: `fg`, `muted`, `line`, `line-strong`, `accent`, `accent-strong`, `surface-muted`, `app`, `bad`, `ok`, `warn`). Der dunkle Modus des Geräts ändert das Papier nicht. Eine Farbe, die kein `#rrggbb` ist, wirft `PdfError` (`bad_color`).
2. **Drei Stile.** «Übersicht»: Kennzahlen (bis vier nebeneinander) und Listen. «Streifen»: ein Streifen je Zeile mit Titel, Zeilen und einem Wert rechts, ein Streifen wird nicht geteilt, ausser er ist höher als eine Seite: dann läuft er als ein Band je Seite weiter (der Wert rechts steht auf der ersten). Eine Zeile einer Liste wird ebenso nicht geteilt, ausser sie ist höher als eine Seite: dann läuft sie Zeile für Zeile weiter, mit dem Kopf der Liste auf jeder Seite. «Formular»: Dokument an Dritte mit Briefkopf, Empfänger, Nummer, Daten, Positionen, Total, Bemerkungen, Unterschriften. Jede Seite hat die Fusszeile «Titel · Gedruckt am 28.11.2026» und «Seite 1 von 3»; eine Liste bricht auf die nächste Seite um und wiederholt ihren Kopf, auf den Folgeseiten steht oben der Titel leise.
3. **Geld und Daten nur durch den Kern.** Eine Zelle ist Text, `{ money: Rappen | null }` oder `{ date: LocalDate }`. Ein Betrag geht in Rappen hinein und kommt als «CHF 4’820.00» heraus (der Apostroph des Kerns), nie ein Float. `money: null` druckt «Preis fehlt». Ein Total wird **berechnet** (`formTotals`, `sumRappen`), nie übernommen; fehlt ein Preis, steht kein Total, sondern der Satz «Total unvollständig …».
4. **Briefkopf.** Name, Zeilen der Adresse, Logo als PNG- oder JPEG-Bytes im Rahmen `LOGO_BOX` (44 × 18 mm), eingepasst und nie gestreckt. Ohne Logo ist der Kopf vollständig. Bytes, die kein Bild sind, ein PNG mit gutem Kopf und abgeschnittenen Daten, und ein Logo, dessen Seiten sich um mehr als 20 : 1 unterscheiden (4000 × 1 px: im Rahmen unsichtbar klein), werfen `PdfError` (`bad_image`); die Ausgabe prüft ein Logo beim Speichern mit `imageInfo` und `logoProblem`. Das Formular nennt den Tag, an dem eine Offerte gilt, mit `dueAs: 'validity'` «Gültig bis»; ohne Angabe (Rechnung) steht «Fällig am». Über dem Titel steht die Art des Papiers klein nur, wenn der Titel sie nicht schon nennt. Zeilen des Empfängers brechen um wie die des Briefkopfs.
5. **Sprache des Dokuments.** `language` ist ein Parameter des Dokuments, unabhängig von der Sprache der App (Standard de-CH). Weitere Sprachen: `createPdfCatalogues({ 'fr-CH': { … } })` und als `catalogues` ins Dokument; was fehlt, fällt Schlüssel für Schlüssel auf de-CH zurück. Jeder Text des PDF steht in `pdfMessages`; was die Branche selbst nennt (die Art des Papiers, «Offerte», Beschreibungen) gibt sie als Daten.
6. **Anrede: offen ([S-07](../../docs/entscheide.md)).** `FormDocument.address` ist `'du'` oder `'sie'`, Pflicht, **ohne Vorgabe**: Ohne Angabe gibt der Typ einen Fehler, und zur Laufzeit wirft `buildFormPdf` einen `PdfError` (`bad_input`). Betroffen sind die Sätze unter `pdfMessages.form.address` (Schluss, Satz über der Unterschrift). Wird S-07 entschieden, bleibt der andere Zweig stehen oder fällt weg, ohne dass ein Aufrufer sich ändert.
7. **Unterschrift.** `signatures: [sig | null]`: ein `PdfSignature` (gezeichnet: PNG in `SIGNATURE_BOX`, nie gestreckt; getippt: der Name kursiv und der Zusatz «(getippt)») oder `null` für einen leeren Platz zum Unterschreiben auf Papier. Darunter Name, Zeitpunkt in Europe/Zurich («28.11.2026, 14:05»; die Daten behalten ISO-UTC; ein `signedAt`, das kein Zeitpunkt ist, wirft `PdfError` `bad_input`) und die Prüfsumme in zwei Zeilen. Der Block wird nie auf zwei Seiten geteilt. **Die Prüfsumme gilt für das Dokument ohne Unterschriften**, denn eine Datei kann ihre eigene Prüfsumme nicht tragen: Dokument bauen, `checksumOf(device, bytes)` aus `@onestrand/web-device`, unterschreiben lassen, das Dokument mit der Unterschrift neu bauen. **`printedOn` des gezeigten Dokuments wird mit der Unterschrift gespeichert** und beim Neubau wieder verwendet, um die Prüfsumme zu prüfen: Die Datei trägt diesen Tag, ein anderer Tag gibt andere Bytes, derselbe Tag dieselben. Die App sagt nie, ob die Unterschrift rechtlich genügt.
8. **Gleiche Daten, gleiche Bytes.** Die Datei trägt den Tag des Drucks (nicht die Uhrzeit) und eine Kennung aus Titel und Tag. So bleibt eine Prüfsumme, was sie war, als das Dokument gezeigt wurde. Was unterschrieben ist, ist gesperrt; das ist Sache des Moduls, das den Datensatz speichert.
9. **Schrift.** Nur die Standardschrift des PDF (Helvetica): ä, ö, ü, ss, Apostroph, Gedankenstrich und «» sind darin. `pdfText` ersetzt Buchstaben, die fehlen, durch ihren Grundbuchstaben, schreibt ≥ ≤ ≠ → ← ′ ″ als `>=` `<=` `!=` `->` `<-` `'` `"`, druckt für einen Buchstaben ohne Ersatz (Kyrillisch, Griechisch, Chinesisch) ein `?`, damit der Verlust zu sehen ist, und lässt andere Symbole weg (Schuld TD-142). Keine Schriftdatei im Bündel.
10. **jsPDF im Bündel.** Das reine Paket importiert jsPDF statisch (kein `import()` im reinen Teil): Die Ausgabe lädt `@onestrand/pdf` erst, wenn das erste PDF entsteht (`const pdf = await import('@onestrand/pdf')`). Die drei optionalen Teile von jsPDF (`html2canvas`, `canvg`, `dompurify`) braucht das Paket nie: Die Ausgabe zeigt in der Konfiguration des Bündlers mit `resolve.alias` auf `@onestrand/pdf/unused-part` (die Galerie zeigt den Weg); das spart etwa 380 kB.

## Die Ansicht vor dem Drucken

```tsx
const pdf = useMemo(() => ({ buildPdf, fileName: 'offerte.pdf', title: 'Offerte' }), [buildPdf]); // buildPdf stabil halten
<DocumentView open={open} onClose={() => setOpen(false)} pdf={pdf} />
```

`DocumentView` ist ein Blatt über dem ganzen Bildschirm (`<dialog>` mit `showModal()`, die Seite dahinter ist gesperrt, der Fokus beginnt auf «Schliessen»). Beim Öffnen baut es das PDF (`pdf.buildPdf`), zeichnet jede Seite als Bild in der Breite des Bildschirms (höchstens 820 px) und zeigt sie untereinander; unten «Schliessen», «Teilen» (`ShareButton`) und «Drucken» (`PrintButton`) aus `@onestrand/web-device/web`, beide mit **derselben Datei**, die die Person gesehen hat. Schlägt der Bau der Datei fehl, sagt ein ruhiger Satz es mit «Noch einmal». Schlägt nur das Zeichnen der Seiten fehl (etwa ohne Verbindung), bleiben «Teilen» und «Drucken» an, und der Satz sagt, dass die Seiten hier nicht zu zeigen sind und das Dokument trotzdem gedruckt oder geteilt werden kann. `DeviceProvider` und `UiProvider` müssen darüber stehen. Texte: `viewMessages`, andere Sprache über `translation`.

pdf.js (Apache-2.0, `pdfjs-dist` 6.5.438, wie in der Herkunft vermerkt) ist selbst gehostet: Bibliothek und Worker kommen von der eigenen Adresse der App, erst beim Öffnen eines Dokuments; kein CDN, kein `eval` (pdf.js 6 hat dafür keine Option mehr), kein WebAssembly (`useWasm: false`); die CSP bleibt `'self'`. Einen leichteren Weg gibt es auf dem iPhone nicht: Sein Browser zeigt in einem Rahmen nur die erste Seite eines PDF. Der Worker ist eine Datei von etwa 1 MB; die Ausgabe nimmt ihn in den Cache für offline. `renderPages` ersetzt die Zeichnung (im Test eine Attrappe).

## Beispiel

```ts
const built = buildFormPdf({
  title: 'Offerte', kind: 'Offerte', number: 'O-2026-014',
  address: 'du', // Pflicht, keine Vorgabe (S-07)
  printedOn: localDate('2026-11-28'), date: localDate('2026-11-28'),
  theme: edition.theme, letterhead: { name: 'Muster Betrieb AG', lines: ['Beispielweg 1'], logo },
  positions: [{ description: 'Unterhaltsreinigung', quantity: '12 h', unitPrice: rappen(6500), amount: rappen(78000) }],
  signatures: [null],
});
const checksum = await checksumOf(device, built.bytes); // vor der Unterschrift
```

## Galerie

`pnpm --filter @onestrand/pdf gallery` zeigt die drei Stile in der Ansicht (`?doc=overview|strips|form`, `&signed=1`, `?scheme=dark`); nur zur Entwicklung, nie ausgeliefert.

## Was nicht hier steht

Die Dokumente einer Branche (Offerte, Rechnung, Rapport: Daten und Texte der Branche), das Speichern und Sperren eines unterschriebenen Dokuments, die Unterschrift selbst (`SignaturePad` in `@onestrand/web-device`), Mehrwertsteuer (Zeilen kommen als `adjustments` vom Aufrufer, das Paket rechnet kein Recht).
