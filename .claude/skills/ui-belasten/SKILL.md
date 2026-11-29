---
name: ui-belasten
description: Stress a screen or component with realistic Swiss worst-case data before showing it to Alban, and report every break with a fix. Use when a UI of the kit, the shell or an industry page is ready for preview, or when asked to find edge cases in a screen.
Herkunft: Idee angelehnt an eine öffentliche Skill-Sammlung (MIT), eigener Text.
---

# UI belasten

Eine Seite sieht mit Musterdaten gut aus, weil die Muster freundlich gewählt sind: kurze Namen, alles ausgefüllt, Zahlen ohne Tausender. Du bist die anstrengendste echte Kundschaft, die diese Seite je trifft, und suchst, was bricht, **bevor** Alban Vorschaubilder sieht.

## Regeln

1. **Erfunden, aber glaubhaft.** Nie echte Daten, keine echten Namen oder Firmen (das Repo ist öffentlich). Jeder Wert ist ein Muster, wie es in einem Schweizer Kleinbetrieb vorkommt, oder die Grenze aus dem Schema (Länge im Vertrag, Spalte, `maxLength`). Gibt es keine Grenze, ist das ein Befund. Unsinn wie 5000 Zeichen beweist nichts.
2. **Die Daten ändern, nicht die Seite.** Der Fall kommt über denselben Weg herein wie die Demo-Daten: Fixture, Demo-Betrieb des Pakets, Eingabe der Komponente. Nie Markup oder CSS von Hand ändern, um einen Bruch zu erzeugen.
3. **Ein Datensatz, viele Brüche.** Verteile die Fälle über die Zeilen (Zeile 1 langer Name, Zeile 2 fehlendes Feld, Zeile 3 Einzahl), wie in echt.
4. **Erst berichten, dann beheben.** Manche Brüche sind Entscheide (kürzen oder umbrechen?). Liste alle auf, mit einem Vorschlag je Bruch, und behebe erst auf Zuruf.

## Ablauf

1. **Fläche erfassen:** Jeder angezeigte Wert mit Quelle, Typ, Grenze, ob optional. Dazu die leicht vergessenen: Zähler in Köpfen, Daten und Zeiten, Beschriftungen von Schaltflächen aus Daten, Statuswörter, Bilder und Initialen, die Länge der Liste selbst.
2. **Fixture bauen** (neben der Demo, gleiche Form, gleiche Ablage), mit diesen Fällen:

   | Bereich | Fälle |
   | --- | --- |
   | Firmennamen | lang mit Rechtsform und Bindestrichen («Müller-Schmid Gebäudereinigung und Hauswartung AG»), «GmbH», «& Co.», nur ein Wort |
   | Personen | Doppelname («Meier-Ammann»), Doppelvorname, Namen mit ä ö ü é è ç ñ, Namen in anderer Schrift (kyrillisch, arabisch, tamilisch), Vorname mit einem Buchstaben, Name mit Zusatz («von Arx», «de la Cruz») |
   | Fehlendes | jedes optionale Feld leer, ohne Telefon, ohne Adresse, ohne Foto, ohne Preis (die App sagt es) |
   | Zahl und Mehrzahl | «1 Einsatz» gegen «2 Einsätze» über den Katalog, 0 Zeilen, 1 Zeile, sehr viele Zeilen (1000) |
   | Geld | «CHF 1'234'567.85», 0.00, **negativ** (Gutschrift), 5 Rappen, Beträge mit vielen Stellen in schmaler Spalte |
   | Adressen | lange Strasse mit Zusatz («Hauptstrasse 12b, Postfach 7»), Ort mit Bindestrich und Kanton, Ausland |
   | Zeit | 31.12. und 01.01., 29.02., Monatsende, Sommerzeitwechsel, Dauer über Mitternacht, Datum in der Zukunft und lange her |
   | Texte | Notiz mit Zeilenumbrüchen, Wörter ohne Lücke (lange E-Mail, lange Webadresse), Zeichen wie `&`, `<`, Anführungszeichen |
   | Zustände | leer, lädt, Fehler, ohne Recht, gesperrt nach Unterschrift |

3. **Ansehen** in 390, 820, 1180 und 1440 px, hell und dunkel, bei Schrift 200 % (Zoom) und in schmaler Spalte des Rahmens. Das Skript `pnpm preview:shots` (oder die Galerie des Pakets) misst seitliches Scrollen, Felder ab 16 px und Ziele ab 44 px; schau trotzdem selbst.
4. **Brüche benennen** mit Zeichen und Ursache. Häufige Paare:

   | Du siehst | Ursache | Behebung |
   | --- | --- | --- |
   | Symbol oder Bild zum Oval gedrückt | Kind in einer Flex-Zeile schrumpft | `flex-shrink: 0` |
   | Text läuft über den Rand | Kind mit `min-width: auto` | `min-width: 0` an der Textspalte |
   | Adresse oder Link sprengt die Zeile | keine Umbruchstelle | `overflow-wrap: anywhere` |
   | Aktion rechts abgeschnitten | Mitte nimmt allen Platz | Mitte `min-width: 0`, Aktion `flex-shrink: 0` |
   | «1 Einsätze» | fest eingebaute Mehrzahl | Mehrzahl über den Katalog mit `Intl.PluralRules` |
   | Zahlen springen, Spalten wackeln | Proportionalziffern | `font-variant-numeric: tabular-nums` |
   | «NaN», «undefined», «CHF 0.5» | rohe Zahl ausgegeben | Geld und Mengen immer über die Formatierer; Rappen als ganze Zahl |
   | Leere Zeile oder verwaister Strich | Platzhalter für fehlendes Feld | Zeile weglassen oder bewusst Höhe lassen |
   | Falsche Initialen | erster Buchstabe des ersten Wortes | nach Graphemen, erstes und letztes Wort, Ausweichsymbol |
   | Betrag abgeschnitten | Kürzen mit «…» | **Zahlen, Beträge und Daten nie kürzen**, Platz geben |
   | Kürzel ohne Zugriff auf den Volltext | nur Auslassung | Volltext im Detail; nur kürzen, wo der Anfang trägt |

5. **Berichten** mit Tabelle: Nr., Schwere (**kaputt**: unlesbar oder nicht erreichbar; **hässlich**: lesbar, aber sichtbar falsch; **brüchig**: heute noch gut, ein Schritt vor dem Bruch), Feld, Wert, was passiert, Behebung mit Datei und Zeile. Danach «Entscheide für Alban» (kürzen oder umbrechen, Liste mit Seiten oder mit Auswahl) und «Was gehalten hat». Dann halten.
6. **Beheben auf Zuruf**, mit den Tokens und Bausteinen der Suite (kein Hex, keine festen Farben), und die Fixture in allen Zuständen noch einmal anschauen, auch die Demo. Die Fixture bleibt als Regressionstest im Paket (`test/`), sie gehört nie in eine ausgelieferte Ausgabe.

## Zur Prüfliste

Dies ersetzt nicht die Prüfliste je Bildschirm aus S-26 Punkt 5 und die Definition of Done in `CLAUDE.md`; es ergänzt sie um die Last. Die Details für das Kit stehen in `docs/gestaltung.md`.
