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

Teilweise erledigt am 28.11.2026: [`zahlungsverkehr.md`](../fakten/zahlungsverkehr.md). Die Quellen (SIX, ESTV, fedlex) liessen sich aus der Arbeitsumgebung nicht öffnen; belegt ist über Suchauszüge, jede Zeile trägt «Auszug» oder «unsicher».

- Schritt 1: Fassung 2.4 (gültig ab 14.11.2026), Zahlteil und Schriftgrössen belegt; Datenelemente, Zeichensatz, QR-Code-Masse offen.
- Schritt 2: SPS 2026, Cash Management 2.3, Referenz in `CdtrRefInf`, Sammelbuchung belegt; Feldpfade und Rückweisungen offen.
- Schritt 3: SPS 2026, Credit Transfer 2.3, `pain.001.001.09`, Zahlungsarten D, S, X, C belegt; Pflichtfelder und Zeichensatz offen.
- Schritt 4: Rechtsstellung und Gliederung belegt, Konten und Herausgeber offen.
- Schritt 5: Sätze belegt; Ziffern 200, 299, 400, 900 belegt (Formular 2024), übrige Ziffern und Pauschalsteuersatz offen; Ausgang der Abstimmung vom 29.11.2026 offen.
- Schritt 6: GeBüV Art. 9 belegt; Mindestinhalt des Abschlusses offen.

Offen bleibt: ein zweiter Anlauf, sobald die Quellen erreichbar sind (Freigabe der Hosts six-group.com, estv.admin.ch, fedlex.admin.ch).
