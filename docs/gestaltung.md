# Gestaltung im Detail

Kleine Regeln für das Kit (`platform/ui`) und den Rahmen (`platform/shell`), die man erst merkt, wenn sie fehlen. Jede mit Grund und Stand. Sie ergänzen [S-26](entscheide.md) (Bedienmuster) und die Prüfliste je Bildschirm; die Last mit Grenzfällen prüft der Skill `ui-belasten`. Stand geprüft am 29.11.2026 in `platform/ui/src/kit.css` und `platform/ui/src/StatTile.tsx` (für `tabular-nums` und `shrink-0` auch in den Bausteinen des Kits).

| Nr. | Regel | Grund | Stand |
| --- | --- | --- | --- |
| G-01 | Beträge, Mengen, Zeiten und Zähler in Tabellenziffern (`font-variant-numeric: tabular-nums`) | Ziffern gleicher Breite lassen Spalten fluchten und Zahlen beim Ändern nicht springen; ein Betrag liest sich nur, wenn die Stellen untereinander stehen | gebaut (Kennzahl, Felder, Listenzeilen) |
| G-02 | Mehrzahl über den Katalog mit `Intl.PluralRules`, nie fest «n Einsätze» | «1 Tagen» und «1 Einsätze» sind Fehler, die Kundschaft sofort sieht; andere Sprachen haben mehr Formen als zwei | offen: [TD-300](schulden.md) |
| G-03 | Ein Datum nach einer Woche absolut («12. März 2026»), nicht «vor 340 Tagen» | Wer ein Datum sucht, rechnet nicht gern zurück; relativ hilft nur, solange man es nicht umrechnen muss | offen: [TD-301](schulden.md) |
| G-04 | Fliesstext höchstens etwa 65 Zeichen breit (`max-width: 65ch`) | Auf dem iPad quer und im Web verliert das Auge bei langen Zeilen die Zeile; Hinweise und Hilfetexte sind betroffen, Tabellen und Felder nicht | offen: [TD-302](schulden.md) |
| G-05 | Rückmeldung beim Drücken (`:active`), sofort und ohne Verzögerung | Eine Schaltfläche, die erst beim Loslassen reagiert, wirkt tot; ohne 300 ms Wartezeit (`touch-action: manipulation`) | gebaut als Farbe (Schaltflächen, Listenzeilen, `kit.css`); eine Bewegung beim Drücken ist offen: [TD-304](schulden.md) |
| G-06 | Keine Bewegung, die sich nicht unterbrechen lässt | Wer während einer Bewegung tippt, muss ankommen, nicht warten; Übergänge sind CSS-Übergänge, keine Abläufe mit festem Ende | gebaut (nur Übergänge, Blatt und Schalter) |
| G-07 | `prefers-reduced-motion` gilt für alles: Bewegung ersetzen durch kurzes Ein- und Ausblenden | Bewegung kann Schwindel auslösen; Farbe und Deckkraft dürfen bleiben, weil sie beim Verstehen helfen | gebaut (`kit.css`, Block `prefers-reduced-motion`, Blatt mit `motion-safe`) |
| G-08 | Aufklappende Teile (Menü, Liste) mit `ease-out` unter 300 ms, nie `ease-in` | `ease-in` beginnt langsam und fühlt sich träge an; was erscheint, soll sofort da sein und zur Ruhe kommen | gebaut für das Blatt (200 ms, `ease-out`); Menüs gibt es noch nicht, die Regel gilt, sobald eines kommt |
| G-09 | Eine Auswahl, die aus einem Knopf aufgeht (Popover, Menü), wächst von diesem Knopf aus (`transform-origin` am Auslöser); ein Dialog bleibt in der Mitte, ein Blatt unten | Der Weg des Auges zeigt, woher etwas kommt und wohin es zurückkehrt | offen: [TD-303](schulden.md), mit dem ersten Menü |
| G-10 | Bilder, Symbole und Initialen nie zusammendrücken (`flex-shrink: 0`) | In einer Zeile schrumpft sonst jedes Kind; aus dem Kreis wird ein Oval, wenn der Name lang ist | gebaut (Symbole, Häkchen, Schalter, Zeilen, Kopfzeile) |

## Wie diese Liste gepflegt wird

- Neue Regel: eine Zeile mit Grund, Stand ehrlich («gebaut», «offen», «nicht nötig, weil …»).
- Offen heisst: eine Schuld in [`schulden.md`](schulden.md), Abschnitt «Gestaltung», mit Kennung; erledigt heisst: Stand hier auf «gebaut» und die Schuld abgehakt.
- Eine Regel wird nur geändert, wenn ihr Grund nicht mehr gilt; dann steht der neue Grund in der Zeile.
- Texte der Oberfläche stehen im Katalog (de-CH, «du», «ss»); die Regeln hier betreffen Form, nicht Wortlaut.
