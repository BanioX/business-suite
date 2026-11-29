# Die Ausgabe «Vor Ort» veröffentlichen (bs.onestrand.ch)

**Albans Vorgabe, 29.11.2026, wörtlich:** «pushe es auf bs.onestrand.ch». Die erste Ausgabe `editions/field` («Vor Ort») läuft unter **bs.onestrand.ch**, gebaut aus `main`. Ausgeliefert werden nur die gebauten Dateien; alle Daten bleiben im Browser des Geräts (CLAUDE.md, harte Regeln). Die Seite steht auf `noindex`.

**Namen bleiben:** Das Cloudflare-Projekt heisst `business-suite` (von Alban am 29.11.2026 angelegt), die Adresse ist `bs.onestrand.ch`. Beides wird nie umbenannt: Eine neue Adresse ist für den Browser eine andere App mit leerem Speicher, und die Daten blieben an der alten Adresse liegen.

## Wie es gebaut wird

Cloudflare baut bei jedem Push auf `main` aus dem Repo. Die Datei [`wrangler.jsonc`](../wrangler.jsonc) im Wurzelordner sagt, was geschieht: `npx wrangler deploy` baut zuerst die Ausgabe (`pnpm --filter @onestrand-edition/field build`) und liefert dann `editions/field/dist` aus, mit den Kopfzeilen aus `_headers` (CSP nur `'self'`, `noindex`). Im Projekt genügen darum die Standardwerte:

| Feld | Wert |
| --- | --- |
| Build-Befehl | leer lassen (der Bau steht in `wrangler.jsonc`) |
| Deploy-Befehl | `npx wrangler deploy` |
| Pfad | leer lassen |
| Production branch | `main` |

## Die Adresse anhängen (einmal)

Im Projekt `business-suite` → **Domains** → **Add Domain** → `bs.onestrand.ch` → **Add**. Cloudflare legt den DNS-Eintrag selbst an, wenn `onestrand.ch` im selben Konto liegt. Danach zeigt bs.onestrand.ch jeden Stand von `main`; mit `?demo` am Ende legt die App auf einem leeren Gerät einen Beispielbetrieb an.

## Wenn etwas nicht klappt

- **Build rot:** im Projekt unter **Deployments** das Log öffnen und den Schluss an Claude schicken.
- **Domain wird nicht angeboten:** `onestrand.ch` liegt in einem anderen Cloudflare-Konto oder nicht bei Cloudflare; dann bei der Domain einen CNAME `bs` auf die Adresse `business-suite.<konto>.workers.dev` setzen.
- **Kosten:** Workers im Gratis-Plan; ein Build pro Push auf `main` liegt weit unter der Grenze. Was Geld kostet, fragt Claude vorher.
