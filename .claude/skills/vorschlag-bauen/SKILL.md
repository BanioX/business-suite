---
name: vorschlag-bauen
description: Turn a conversation with Alban into an order file under docs/auftraege/ in the suite's format, with user stories, test seams and an out-of-scope list, and register it. Use when a feature or package has been talked through and needs an order before any code is written.
Herkunft: Idee angelehnt an eine öffentliche Skill-Sammlung (MIT), eigener Text.
---

# Vorschlag bauen

«Erst Plan, dann Code» (CLAUDE.md, Arbeitsweise 1). Dieser Skill macht aus einem Gespräch einen Auftrag, den ein Agent ohne Rückfragen umsetzen kann. Du interviewst nicht mehr (dafür ist `entscheid-klaeren`), du fasst zusammen, was geklärt ist; ist ein grosser Entscheid noch offen, stopp und frag.

## Vorgehen

1. **Lesen:** `CLAUDE.md`, `docs/auftraege/README.md` (Vorlage und Tabelle), ein ähnlicher Auftrag als Muster, `docs/plattform.md` oder den Steckbrief unter `docs/branchen/`, `docs/entscheide.md` und die ADRs im Bereich, das Glossar. Nutze deren Wörter.
2. **Nähte vorschlagen:** Wo sitzen die Tests? Bevorzuge bestehende Nähte (Vertrag, Paket-Export, Oberfläche über Rollen und Beschriftungen) und die höchstmögliche. Je weniger, desto besser; ideal ist eine. Lass Alban bestätigen, bevor du den Auftrag fertig schreibst.
3. **Schreiben** nach der Vorlage in `docs/auftraege/README.md`, Datei `docs/auftraege/<kennung>-<kurzname>.md`.
4. **Eintragen:** Zeile in der Tabelle von `docs/auftraege/README.md` (Nr., Auftrag, Wer, Voraussetzung, Stand «offen») und der Eintrag in `registry/owners.json` unter `orders`, mit `role` und den **genau benötigten** Schreibpfaden (nichts Breites; Doku-Dateien einzeln benennen). `pnpm ownership` muss danach grün sein.

## Aufbau des Auftrags

Die Teile der Vorlage bleiben, zwei werden eingefügt, einer angehängt:

1. **Kopf:** Rolle, Voraussetzung, Welle.
2. **Ziel:** ein Absatz, was danach geht, das vorher nicht ging.
3. **Nutzergeschichten (neu):** nummeriert, «Als <Rolle> will ich …, damit …». Sie decken **Büro und Mitarbeitende** ab (die Rollen aus S-26: Inhaber:in, Büro, Vorarbeit, Mitarbeitende, Kundschaft nur als Empfänger von Dokumenten), den Papier-Weg (PDF), den Offline-Fall und den Fehlerfall. Lieber zwölf kurze als drei lange. Jede Geschichte ist später ein Punkt der Abnahme oder fällt bewusst weg.
4. **Lesestoff:** Dateien in der Reihenfolge, in der sie gebraucht werden, mit Pfad.
5. **Pfade:** Schreiben, Nur lesen, Tabu. Keine Branche schreibt in `platform/`, keine Plattform in `industries/<id>/` (zusammenarbeit.md); Randen und Rettich nur lesen.
6. **Prüfnähte (neu):** Tabelle mit Naht, was dort geprüft wird, was nicht, und wie der erwartete Wert unabhängig entsteht (Quelle in `docs/fakten/`, Rechenbeispiel). Dazu der Verweis auf den Skill `pruefnaht`.
7. **Schritte:** nummeriert, auf etwa 40 bis 60 Agentenschritte je Stufe geschnitten (L-S96), mit Dateinamen statt Ordnern, je Schritt, was sichtbar wird. Gross heisst: in Stufen teilen.
8. **Abnahme:** Kontrollkästchen, jedes prüfbar, mit Verweis auf die Nutzergeschichte, die es belegt.
9. **Testweg:** die Befehle (`pnpm exec vitest run --project <ordner>`, `pnpm --filter … typecheck`, `pnpm check`, bei Oberfläche `pnpm preview:shots`).
10. **Stopp-Regeln:** wie W0-01, dazu was in diesem Auftrag Alban gehört (Geld, Preise, Datenfluss, Namen).
11. **Bericht:** was der Agent abgibt (Bilder, Stand, Schulden, Anträge).
12. **Ausserhalb (neu):** was dieser Auftrag nicht tut und wohin es gehört (anderer Auftrag, Schuld, später). Das verhindert schleichende Ausweitung.
13. **Stand:** leer, der Agent führt ihn nach.

## Regeln für den Text

- Deutsch (Schweiz), «ss», «du», ruhig; Code und Bezeichner englisch.
- Keine Preise, kein Geschäftsmodell, keine fremden Produkte, keine echten Namen; **kein Recht ohne Quelle**, verweise auf `docs/fakten/`.
- Keine Pfade im Text, die schnell veralten, ausser unter «Pfade» und «Lesestoff».
- Was Geld kostet, Daten vom Gerät lässt oder vom Plan abweicht, ist Albans Entscheid: nicht still entscheiden, sondern in `docs/entscheide.md` eintragen und im Auftrag als «wartet auf» nennen.

## Danach

Sag Alban in drei Sätzen, was im Auftrag steht, welche Nähte du vorschlägst und was ausserhalb liegt. Starte keinen Agenten ohne sein Ja; der Startsatz steht in `docs/auftraege/README.md`.
