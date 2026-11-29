# Onestrand Business Suite

Eine local-first Plattform für Schweizer Kleinbetriebe mit 1 bis 20 Personen, die bei der Digitalisierung zurückliegen. Aus einer gemeinsamen Plattform entstehen installierbare Apps für iPhone, iPad und Web, je für eine Arbeitsweise: Gastronomie (Randen), Arbeit am Objekt der Kundschaft (Reinigung, Hauswartung, Maler, Dach, Umzug, Haustechnik, Garten), kleine Hotels, Termine und Kurse (Coiffeur, Fitness).

Ohne Konto, ohne Server: Die Daten bleiben auf den Geräten des Betriebs. Offerten, Rapporte, Rechnungen mit QR-Zahlteil, Stunden, Belege und Checklisten an einem Ort, in der Sprache der Branche.

**Stand 29.11.2026:** Fundament, Zusammensetzen, Oberfläche und offene Schnittstelle sind gebaut und geprüft; die erste Ausgabe «Vor Ort» (`editions/field`) mit der Referenz-Branche `muster` läuft im Build, der Test im echten Browser folgt. Was das Produkt können muss, steht im [PRD](docs/prd.md).

| Gebaut | Pakete |
| --- | --- |
| Fundament (W0-01) | `core`, `contract`, `storage`, `ledger`, `testing`, Werkzeuge mit `pnpm check` und Wächtern |
| Zusammensetzen (W0-02) | `features`, `access`, `business`, `i18n`, `manifest`, `web-data`, Referenz-Branche `industries/muster`, `pnpm industry:new`, `pnpm check:industry` |
| Oberfläche (W0-03) | `ui` (UI-Kit), `web-device` (Kamera, QR, Unterschrift, Teilen, Drucken), `pdf`, `shell` (Rahmen mit fünf Punkten, Einstellungen, Einrichten), `today` («Heute»), Ausgabe `editions/field` |
| Offene Schnittstelle (W0-04) | `client`, `assistant` (Werkzeuge und Vorschläge für einen Assistenten), `cli` (Sicherungsdatei prüfen, abfragen, exportieren) |

```
pnpm install
pnpm check                                   # alle Prüfungen, Zeile ALL=GREEN|RED
pnpm --filter @onestrand-edition/field dev   # die Ausgabe «Vor Ort» lokal, ?demo legt einen Beispielbetrieb an
```

| Lesen | Was dort steht |
| --- | --- |
| [PRD](docs/prd.md) | Produkt, Rollen, Nutzergeschichten, Anforderungen, Erfolgskriterien |
| [Zielbild](docs/zielbild.md) | für wen, was «stemmbar» heisst |
| [Architektur](docs/architektur.md) | Plattform, Branchen, Ausgaben; Repo; Datenmodell; Abgleich; Sprachen |
| [Plattform-Module](docs/plattform.md) | alle gemeinsamen Pakete mit Herkunft und Welle |
| [Branchen](docs/branchen/README.md) | Steckbriefe aller Branchen mit Abläufen, Modulen, Recht und MVP |
| [Fahrplan](docs/fahrplan.md) | Wellen 0 bis 7, was parallel geht |
| [Aufträge](docs/auftraege/README.md) | fertige Aufträge zum Weitergeben an Agenten |
| [Entscheide](docs/entscheide.md) | was Alban entscheidet |
| [ADRs](docs/adr/README.md) | Architektur-Entscheide |

Regeln für Agenten: [`CLAUDE.md`](CLAUDE.md), Karte: [`AGENTS.md`](AGENTS.md).

## Lizenz

Proprietär, alle Rechte vorbehalten ([`LICENSE`](LICENSE)). Das Repo ist öffentlich einsehbar; verwenden darf den Inhalt ohne schriftliche Zustimmung niemand.
