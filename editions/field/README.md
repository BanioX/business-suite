# Vor Ort (`editions/field`)

Die erste Ausgabe der Suite (Arbeitstitel «Vor Ort»; Name und Symbol sind Albans Entscheid S-05). Sie setzt die Plattform und die Referenz-Branche `muster` zusammen und ist damit der Beweis, dass der ganze Weg vom Register bis zum Bildschirm trägt, bevor eine echte Branche darauf baut. Eine installierbare PWA für iPhone, iPad und Web: Daten nur auf dem Gerät, ohne Konto, auch ohne Empfang.

## Aufbau

| Datei | Was |
| --- | --- |
| `edition.ts` | `defineEdition`: Kennung `field`, Datenbank `field`, Präfix `field:`, Sicherungsformat `field-backup`, Umschlag `field-encrypted` (**nie umbenennen**, `registry/names.json`); die Branche `muster` und ihre Texte |
| `theme.ts` | die Farben nach S-27, hell und dunkel; `pnpm contrast` misst jedes Paar |
| `schema-ledger.json` | die Geschichte des Schemas der Datenbank, nur angefügt; ein Test hält sie gegen die Tabellen |
| `src/` | `main.tsx` (hängt die App ein), `App.tsx` (`EditionStart`, Wahl von Betrieb und Person, `EditionShell`), `open.ts` (Ausgabe zusammengesetzt, Betrieb anlegen, Demo-Betrieb) |
| `vite.config.ts` | schreibt `themeCss` beim Bauen in eine CSS-Datei (kein Stil im Dokument), wendet `public/_headers` in `vite preview` an, ersetzt die ungenutzten Teile von jsPDF, macht die App mit `vite-plugin-pwa` installierbar und offline (Vorspeicher der App und des Workers von pdf.js, sonst nichts) |
| `public/_headers`, `index.html` | CSP nur `'self'` (dazu `img-src blob: data:` für die Vorschau von Fotos), `noindex`, Kamera nur für die App, kein Standort |
| `wrangler.jsonc` | nur für `wrangler dev` hier; veröffentlicht wird über die `wrangler.jsonc` im Wurzelordner (Projekt `business-suite`, bs.onestrand.ch, siehe [`docs/veroeffentlichen.md`](../../docs/veroeffentlichen.md)) |

Die Ausgabe ist ein Paket (`@onestrand-edition/field`); `index.html`, `public/_headers` und `vite.config.ts` folgen der Gastro-Ausgabe (Herkunft in `docs/herkunft.md`).

## Starten und bauen

```
pnpm install
pnpm --filter @onestrand-edition/field dev          # http://localhost:5173
pnpm --filter @onestrand-edition/field build        # dist/ mit Service Worker und Manifest
pnpm --filter @onestrand-edition/field preview      # dist/ mit den Headern von public/_headers
pnpm exec vitest run --project field                # Tests der Ausgabe
pnpm --filter @onestrand-edition/field e2e          # baut, startet die Vorschau, Playwright mit axe (Chromium vorinstalliert, PW_CHROMIUM_EXECUTABLE setzt den Pfad)
pnpm preview:shots [ordner]                         # Bilder von Heute, Liste, Eintrag, Erfassen, Einstellungen (390 und 1180 px, hell und dunkel) und sheet.png
```

`?demo` an der Adresse legt auf einem Gerät ohne Betrieb den erfundenen Demo-Betrieb von `muster` an (SE-21); ein Gerät mit Betrieb bleibt unberührt. Der Build lädt `vite` mit `--configLoader runner`, weil die Pakete der Suite TypeScript ohne Endung importieren.

## Was noch fehlt

Das E2E läuft noch nicht in der CI (TD-320); Sichern und Zurückholen im Browser und der Test auf einem echten iPhone fehlen (TD-319).
