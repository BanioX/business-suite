# F-01 Fakten für Geld und Buchhaltung (Welle 2)

**Rolle:** `facts` · **Voraussetzung:** keine · **Anlass:** [S-30](../entscheide.md) (Buchhaltung in drei Stufen, Alban 28.11.2026)

## Ziel

Welle 2 baut QR-Rechnung, Zahlungseingang aus Bankdateien, Zahlungsdateien für Kreditoren und Buchungssätze. Jede Zahl, jedes Format und jede Pflicht, die diese Pakete brauchen, steht vorher mit Quelle und Prüfdatum in [`docs/fakten/`](../fakten/README.md).

## Pfade

- **Schreiben:** `docs/fakten/**`, dieser Auftrag (Abschnitt «Stand»)
- **Tabu:** Code, Register, alles ausserhalb von `docs/fakten/`; Namen von Software-Produkten (das Repo ist öffentlich)

## Schritte

1. **QR-Rechnung:** geltende Fassung der Implementation Guidelines der Swiss Payment Standards (Datenelemente, strukturierte Adressen, QR-IBAN mit QR-Referenz, IBAN mit Creditor Reference, Zeichensatz, Masse des Zahlteils, Schweizerkreuz).
2. **Bankdateien:** camt.053 und camt.054 nach den Swiss Payment Standards (Version, welche Felder eine Zahlung mit Referenz trägt, Sammelbuchungen, Rückweisungen).
3. **Zahlungsdatei:** pain.001 nach den Swiss Payment Standards (Version, Zahlungsarten, Pflichtfelder, Zeichensatz).
4. **Kontenrahmen KMU** (Herausgeber, Gliederung der Klassen 1 bis 9, die Konten, die eine Rechnung, eine Zahlung, Kasse, Belege, MWST und Löhne berühren) als Richtwert.
5. **MWST:** geltende Sätze mit Gültigkeit ab, Abrechnungsarten (effektiv, Saldosteuersatz, Pauschalsteuersatz), Abrechnungsperioden, die Ziffern des Abrechnungsformulars, die eine Vorbereitung füllen kann; die Abstimmung vom 29.11.2026, falls sie Sätze betrifft, mit Stand.
6. **Buchführung:** was eine Einnahmen-Ausgaben-Rechnung, eine doppelte Buchhaltung und ein Abschluss nach OR mindestens enthalten; Aufbewahrung und Unveränderbarkeit nach GeBüV, soweit nicht schon in `geld-steuern.md`.

## Abnahme

Jede Zeile hat Quelle (Behörde, Verband, Norm), Prüfdatum und Kennzeichen wie in den bestehenden Dateien; Richtwerte heissen Richtwert; Unsicheres ist als unsicher markiert. Keine Produktnamen. Die Wächter (`pnpm guards`) bleiben grün.

## Stand

**28.11.2026, zweiter Durchgang:** Die Schritte 1 bis 4 und 6 stehen in [`fakten/zahlungsverkehr.md`](../fakten/zahlungsverkehr.md) aus den Dokumenten selbst (Implementation Guidelines QR-Rechnung 2.4, Cash Management 2.3, Credit Transfer 2.3, Schulversion des Kontenrahmens KMU auf dem KMU-Portal, OR und GeBüV auf Fedlex). Schritt 5 ist teilweise belegt (Sätze und Grenzen des Saldosteuersatzes); offen sind das Abrechnungsformular 2026 mit seinen Ziffern (die Formulare liegen auf `estv2.admin.ch`, das gesperrt ist), die Pauschalsteuersätze, die Syntax der Rechnungsinformationen der QR-Rechnung, Saldi und Buchungscodes in camt, Ausführungsdatum und Gebühren in pain.001, ob die GeBüV von 2013 noch gilt, die ElDI-V und das Ergebnis der Abstimmung vom 29.11.2026. Diese Punkte schliesst ein dritter Durchgang vor dem Bau der Pakete von Welle 2.
