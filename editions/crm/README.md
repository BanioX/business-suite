# Onestrand CRM (`editions/crm`)

Die Ausgabe für die eigene Kundschaft eines Betriebs ([S-31](../../docs/entscheide.md), Auftrag [A-01](../../docs/auftraege/a-01-onestrand-crm.md)). Sie setzt den Betrieb und das Modul Kundschaft (`@onestrand/customers`) zusammen, ohne Branche, aus derselben Plattform wie «Vor Ort». Eine installierbare PWA für iPhone, iPad und Web: Daten nur auf dem Gerät, ohne Konto, auch ohne Empfang. Onestrand führt darin als Erstes seine eigene Kundschaft.

## Aufbau

| Datei | Was |
| --- | --- |
| `edition.ts` | `defineEdition`: Kennung `crm`, Datenbank `crm`, Präfix `crm:`, Sicherungsformat `crm-backup`, Umschlag `crm-encrypted` (**nie umbenennen**, `registry/names.json`); das Modul Kundschaft und seine Seiten |
| `theme.ts` | die Farben des Hauses Onestrand wie bei «Vor Ort» (S-27); `pnpm contrast` misst jedes Paar |
| `schema-ledger.json` | die Geschichte des Schemas der Datenbank, nur angefügt; ein Test hält sie gegen die Tabellen |
| `src/` | `main.tsx`, `App.tsx` (Start, Wahl von Betrieb und Person, Shell), `open.ts` (Ausgabe zusammengesetzt, Betrieb anlegen, Demo-Betrieb mit erfundener Kundschaft) |
| `vite.config.ts`, `public/_headers`, `index.html` | wie bei «Vor Ort»: Thema als Datei, CSP nur `'self'`, `noindex`, installierbar und offline |
| `wrangler.jsonc` | das Cloudflare-Projekt (Vorschlag `onestrand-crm`, wartet auf Albans Bestätigung, S-31 Punkt 5) |

## Starten und bauen

```
pnpm --filter @onestrand-edition/crm dev       # lokal; /?demo legt einen Beispielbetrieb an
pnpm --filter @onestrand-edition/crm build     # dist/ mit Service Worker
pnpm --filter @onestrand-edition/crm e2e       # Playwright mit axe, vier Ansichten, hell und dunkel, offline (Port 4174)
```
