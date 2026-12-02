# A-01: Ausgabe «Onestrand CRM»

- **Rolle:** Plattform-Agent (Ausgabe), je Stufe ein Lauf
- **Voraussetzung:** W1-00 (Verträge) und je Stufe die Pakete unten
- **Welle:** 1, Rechnung in Welle 2
- **Entscheid:** [S-31](../entscheide.md), Kundschaft als kleines CRM nach [S-29](../entscheide.md), Punkt 2

## Ziel

Onestrand führt seine eigene Kundschaft in einer installierbaren App der Suite: Firmen und Personen mit Kontakten, Notizen, Verlauf und einem nächsten Schritt mit Datum, der in «Heute» erscheint; Aufträge von der Anfrage bis zur Verrechnung; Erinnerungen; später Offerte und Rechnung. Alles auf dem Handy, ohne Konto und ohne Server. Die Ausgabe nimmt nur Pakete der Plattform; was ihr fehlt, ist ein Plattform-Antrag, keine eigene Lösung.

## Nutzergeschichten

1. Als Inhaber:in will ich eine Firma mit Adresse und eine oder mehrere Kontaktpersonen anlegen, damit ich weiss, mit wem ich spreche. (Stufe 1)
2. Als Inhaber:in will ich eine Privatperson ohne Firma anlegen können, damit auch Einzelkundschaft Platz hat. (Stufe 1)
3. Als Inhaber:in will ich eine Notiz zu einem Gespräch schreiben, die mit Datum im Verlauf bleibt, damit ich beim nächsten Anruf weiss, was war. (Stufe 1)
4. Als Inhaber:in will ich je Kundschaft einen nächsten Schritt mit Datum setzen, der am Tag in «Heute» steht, damit ich niemanden vergesse. (Stufe 1)
5. Als Inhaber:in will ich meine bisherige Tabelle als CSV einlesen und vor dem Speichern sehen, was entsteht, damit ich nichts von Hand abtippen muss. (Stufe 1)
6. Als Inhaber:in will ich die Kundschaft suchen und nach Stand filtern, damit ich bei vielen Einträgen schnell finde. (Stufe 1)
7. Als Inhaber:in will ich anrufen, eine E-Mail schreiben oder die Adresse in der Karte öffnen, direkt aus dem Kontakt, damit ich nichts kopieren muss. (Stufe 1)
8. Als Inhaber:in will ich je Kundschaft Aufträge mit Status sehen (Anfrage, Offerte, erteilt, ausgeführt, abgenommen, verrechnet), damit ich weiss, wo jedes Geschäft steht. (Stufe 2)
9. Als Inhaber:in will ich meine Leistungen einmal anlegen und in Aufträgen wählen, damit ich sie nicht jedes Mal neu beschreibe. (Stufe 2)
10. Als Inhaber:in will ich im Verlauf sehen, was geschah (angelegt, Notiz, Status gewechselt), aus den Ereignissen gelesen, nie doppelt erfasst. (Stufe 2)
11. Als Inhaber:in will ich einen nächsten Schritt als Kalenderdatei teilen, damit er im Kalender des Handys steht. (Stufe 3)
12. Als Inhaber:in will ich eine Offerte und eine Rechnung mit QR-Zahlteil als PDF teilen. (Stufe 4, Welle 2)
13. Als Inhaber:in will ich alles sichern und auf einem neuen Gerät wiederherstellen, damit ein verlorenes Handy nichts kostet. (jede Stufe)
14. Ohne Netz geht alles ausser dem Teilen; ein Fehler beim Einlesen nennt Zeile und Spalte und speichert nichts.

## Lesestoff

1. `CLAUDE.md`, [S-29](../entscheide.md) und [S-31](../entscheide.md)
2. `editions/field/README.md`, `editions/field/edition.ts`, `editions/field/src/main.tsx` (das Muster einer Ausgabe)
3. `api.md` von `platform/manifest`, `platform/shell`, `platform/customers` (ab Stufe 1), `platform/jobs` und `platform/catalog` (ab Stufe 2), `platform/calendar` (ab Stufe 3)
4. [`../veroeffentlichen.md`](../veroeffentlichen.md)

## Pfade

- **Schreiben:** `editions/crm/**`, `docs/auftraege/a-01-onestrand-crm.md` (Stand), `docs/schulden.md`, `docs/nebenwirkungen.md`, `docs/lernbuch.md`, `docs/glossar.md`
- **Nur lesen:** `platform/**`, `editions/field/**`, `registry/**`
- **Tabu:** `industries/**`, Randen, Rettich. Fehlt einem Paket etwas, schreibst du einen Plattform-Antrag (Abschnitt «Bericht»), statt es in der Ausgabe nachzubauen. Kennungen in `registry/names.json` und die CI trägt der Kopf ein.

## Prüfnähte

| Naht | Was geprüft wird | Was nicht | Erwarteter Wert |
| --- | --- | --- | --- |
| E2E der Ausgabe (Playwright mit axe, vier Ansichten, hell und dunkel, offline) | die Geschichten 1 bis 7 und 13 am gebauten Stand | die Regeln der Pakete (die prüfen die Pakete selbst) | eine Beispiel-CSV mit drei Zeilen unter `editions/crm/e2e/fixtures/`, von Hand geschrieben, ohne echte Namen |
| Test der Ausgabe (`edition.test.ts`) | eingefrorene Namen, Zusammensetzen ohne Befund, CSP und `noindex` | Oberfläche | die Werte aus S-31, Punkt 5 |

Siehe Skill `pruefnaht`.

## Schritte

**Stufe 1: Kundschaft** (Voraussetzung W1-02, Teil Kundschaft)

1. `editions/crm/edition.ts` mit `defineEdition`: Kennung `crm`, Datenbank `crm`, Präfix `crm:`, Format `crm-backup`, Titel «Onestrand CRM»; Module der Plattform, keine Branche. Verlangt `defineEdition` eine Branche oder eine Betriebsart, die kein Paket liefert: Plattform-Antrag, keine Schein-Branche.
2. `theme.ts` aus den Farben des Hauses Onestrand (Schwarz, Silber, Blau); der Kontrast-Wächter bleibt grün, sonst die Werte aus S-27.
3. Vite-App, Service Worker, `public/_headers` (CSP nur `'self'`, `noindex`), Manifest und Symbole wie bei `field`; `?demo` legt einen Beispielbetrieb mit erfundener Kundschaft an.
4. Die Seiten der Kundschaft aus `platform/customers` einsetzen; der nächste Schritt als Karte in «Heute».
5. Einlesen der CSV mit der Vorlage unten; Vorschau, dann speichern.
6. E2E und Vorschaubilder (`pnpm preview:shots`, iPhone und iPad, hell und dunkel).
7. `editions/crm/wrangler.jsonc` mit dem Projektnamen aus S-31, Punkt 5, erst wenn Alban ihn bestätigt hat; nicht selbst ausliefern.

**Stufe 2: Aufträge und Leistungen** (Voraussetzung W1-03, W1-04 Teil Auftrag und Status): Aufträge je Kundschaft, Liste nach Status, Leistungen, Verlauf aus den Ereignissen.

**Stufe 3: Erinnerungen** (Voraussetzung W1-06 Teil Kalender): nächster Schritt als Erinnerung und Kalenderdatei.

**Stufe 4: Offerte und Rechnung** (Voraussetzung P-29 aus Welle 2).

### Vorlage der Tabelle (CSV, erste Zeile)

```
Firma;Vorname;Nachname;Telefon;E-Mail;Strasse;PLZ;Ort;Branche;Stand;Nächster Schritt;Datum;Notiz
```

Trennzeichen Semikolon oder Komma, UTF-8; `Datum` als `TT.MM.JJJJ`. `Firma` oder `Nachname` muss stehen. `Stand` und `Branche` kommen in Stufe 1 als Notiz in den Verlauf, in Stufe 2 kann daraus ein Auftrag werden.

## Abnahme

- [ ] Geschichten 1 bis 7, 13 und 14 im E2E belegt, in allen vier Ansichten, hell und dunkel, ohne Befund von axe
- [ ] Die eingefrorenen Namen stehen im Test der Ausgabe und im Bericht für `registry/names.json`
- [ ] Ohne Netz startet die App und speichert
- [ ] Keine echten Namen in Demo-Daten, Fixtures und Bildern
- [ ] `pnpm check` mit `ALL=GREEN`

## Testweg

```
pnpm exec vitest run --project crm
pnpm --filter @onestrand-edition/crm typecheck
pnpm --filter @onestrand-edition/crm build
pnpm --filter @onestrand-edition/crm e2e
pnpm check
```

## Stopp-Regeln

Wie [W0-01](w0-01-fundament.md). Alban gehören: Adresse und Projektname (S-31, Punkt 5), alles, was Geld kostet, und jede Funktion, bei der Daten das Gerät verlassen würden.

## Bericht

Stand je Stufe, Vorschaubilder, Plattform-Anträge, die Namen für das Register, Schulden.

## Ausserhalb

- Geschäftliches (Preise, Bedingungen, Lizenzen): private Ablage, nie im Repo.
- Anbindung an Adressbücher, E-Mail oder Kalender-Dienste: nie (CLAUDE.md, harte Regeln); nur Kontakt wählen, Datei, Kalenderdatei.
- Abgleich zwischen zwei Geräten: Welle 3 (P-40).
- Objekte, Pläne, Checklisten: nicht in dieser Ausgabe.

## Stand

**Stufe 1 gebaut, 2.12.2026** (ohne Einlesen der Tabelle, Schuld TD-324): Ausgabe `editions/crm` mit Kundschaft, Kontakten, Notizen, nächstem Schritt in «Heute», Suche, Demo-Betrieb unter `?demo`. Dazu in der Plattform: Use Cases der Kundschaft (W1-02) und `defineModuleWeb` in der Shell, damit ein Modul die Seite seines Ortes bringt. E2E grün in vier Ansichten, hell und dunkel, mit axe und offline. Wartet auf Alban: das Cloudflare-Projekt und die Adresse (S-31, Punkt 5).
