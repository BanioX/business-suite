---
name: pruefnaht
description: Write tests with value for the Onestrand Business Suite: behaviour at the public seam, independent expected values, vertical slices, each important test proven able to fail. Use when adding or reviewing tests for a platform package, an industry or a screen, or when a test feels useless.
Herkunft: Idee angelehnt an eine öffentliche Skill-Sammlung (MIT), eigener Text.
---

# Prüfnaht

Ein Test ist wertvoll, wenn er rot wird, sobald sich das Verhalten ändert, und grün bleibt, wenn nur der Aufbau sich ändert. Die **Naht** ist die öffentliche Grenze, an der du das Verhalten beobachtest.

## Wo die Nähte sind

- **Vertrag** (`@onestrand/contract` und das zusammengesetzte Register): Befehle und Abfragen mit Eingabe, Ergebnis, Ereignis und Recht. Das ist die höchste Naht; die meisten Tests gehören hierher.
- **Paket:** nur was `src/index.ts` exportiert (`api.md` beschreibt es). Kein Import aus einem inneren Pfad.
- **Oberfläche:** über Rollen und Beschriftungen wie ein Mensch (`getByRole`, `getByLabelText`), mit dem Test-Kit von `@onestrand/testing` oder dem Kit des Pakets. Nie über Klassen, Test-IDs aus Gewohnheit oder den Aufbau des Baums.
- **Papier:** ein PDF über seinen Text und seine Summen, nicht über Zeichenbefehle.

Vor dem ersten Test schreibst du die Nähte auf, die du prüfst, je mit einer Zeile «fängt …, fängt nicht …». Die Nähte eines Auftrags stehen im Abschnitt «Prüfnähte»; ändern sie sich, sag es im Bericht.

## Regeln

1. **Verhalten, nicht Innenleben.** Kein privater Zustand, kein Zählen von Aufrufen, kein Mock eines eigenen Moduls. Mocken nur an der Grenze nach aussen, und die ist in der Suite ein **Port** (Uhr, Speicher, Gerät, Zufall, Modell); dafür gibt es Attrappen im Testpaket.
2. **Keine Tautologie.** Der erwartete Wert kommt aus einer unabhängigen Quelle: ein von Hand gerechnetes Beispiel, eine Zahl aus `docs/fakten/` mit Quelle, ein Fall aus dem Steckbrief der Branche. Nie dieselbe Rechnung noch einmal im Test. Beispiel: Eine Rechnung mit 7.7 % ist «Nettobetrag 1'000.00, Steuer 77.00, Brutto 1'077.00» als Literale, nicht `netto * 0.077`.
3. **Geld und Zeit als Literale:** Rappen als ganze Zahlen, Tage als `'2026-03-31'`, Zeitpunkte als ISO-UTC; die Uhr kommt aus dem Port, nie aus `Date.now()`.
4. **Senkrechte Scheiben.** Ein Test, dann genau so viel Code, dass er grün wird, dann der nächste. Nicht erst alle Tests und dann den Code: So prüfst du erfundenes Verhalten.
5. **Ein Verhalten je Test**, mit einem Namen, der sagt, was gilt («eine Rechnung nach dem Versand lässt sich nur durch eine Gutschrift korrigieren»).
6. **Randfälle der Suite gehören dazu:** Recht fehlt (Befehl abgewiesen, kein Ereignis), Preis fehlt (die App sagt es), gesperrt nach Unterschrift, Offline, leere Liste, Rundung auf 5 Rappen, wo die Fakten sie verlangen.

## Den Test rot sehen

Jeder wichtige Test wird einmal **als fähig zu scheitern bewiesen**: Brich die Zeile, die er schützt, **auf einer Kopie** (Datei sichern, ändern, Test laufen lassen, rot sehen, Datei zurückspielen). Im Bericht steht je Test, was du gebrochen hast («rot gesehen: …»). Nichts Zerbrochenes bleibt liegen.

## Umfang und Befehle

- Ein Auftrag hält sich an die Grenzen seiner Briefe: eine Stufe sind etwa 40 bis 60 Schritte (L-S96); lieber weniger Tests mit Wert als viele ohne.
- Nur den eigenen Ordner prüfen: `pnpm exec vitest run --project <ordner>`, `pnpm --filter @onestrand/<paket> typecheck`, `pnpm exec eslint <pfade> --max-warnings 0`, `pnpm exec prettier --check <pfade>`; Abdeckung mit `--coverage --coverage.include='src/**'`.
- Zum Schluss `pnpm check` und die Zeile `ALL=`; in den Verlauf nur die Zeilen `exit=` und `ALL=` nehmen, nicht die ganze Ausgabe.
- Keine echten Namen und Preise in Fixtures; Demo-Betriebe sind erfunden.

## Anzeichen eines schlechten Tests

Er bricht beim Umbauen ohne Verhaltensänderung. Er bleibt grün, wenn du die Logik löschst. Er prüft eine Zahl, die er selbst rechnet. Er braucht drei Mocks zum Aufbau. Dann: weglöschen oder an der Naht neu schreiben.
