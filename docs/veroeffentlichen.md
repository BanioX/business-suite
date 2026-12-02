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

Eine eigene Adresse lässt sich einem Worker nur geben, wenn die Domain als Zone im selben Cloudflare-Konto liegt. `onestrand.ch` liegt mit ihrer DNS-Zone beim Anbieter, bei dem die Domain gekauft ist (die Website läuft über GitHub Pages, siehe README von `BanioX/onestrand`). Ein CNAME dort auf `*.workers.dev` genügt nicht: Cloudflare liefert dann einen Fehler statt der App. Darum zieht die DNS-Zone einmal zu Cloudflare (Gratis-Plan):

1. Cloudflare → «Connect your domain»: **`onestrand.ch`** eintragen (ohne `bs.`; eine Unterdomain nimmt Cloudflare im Gratis-Plan nicht als Zone). Bei den KI-Einstellungen «I monetize pages that serve ads» abwählen (keine Werbung), Search «Allow» (gilt für die Website; die App steht selbst auf `noindex`), Training «Disallow».
2. Plan **Free** wählen (0 Franken).
3. Die übernommenen DNS-Einträge prüfen: die vier A- und vier AAAA-Einträge der Hauptdomain auf GitHub und `www` als CNAME auf `baniox.github.io` (Tabelle im README von `BanioX/onestrand`). Diese Einträge auf **DNS only** (graue Wolke) stellen, damit GitHub sein Zertifikat weiter selbst ausstellt. Ein TXT-Eintrag `_github-pages-challenge-…` bleibt, wie er ist.
4. Cloudflare nennt zwei Nameserver. Beim Anbieter der Domain zuerst DNSSEC für `onestrand.ch` ausschalten, falls es an ist, dann unter der Domain die Nameserver auf die zwei von Cloudflare umstellen.
5. Warten, bis Cloudflare die Zone als **Active** meldet (Minuten bis einige Stunden; Cloudflare schickt eine E-Mail).
6. Im Projekt `business-suite` → **Domains** → **Add Domain** → `bs.onestrand.ch` → **Add**. Cloudflare legt den DNS-Eintrag und das Zertifikat selbst an.

Danach zeigt bs.onestrand.ch jeden Stand von `main`; mit `?demo` am Ende legt die App auf einem leeren Gerät einen Beispielbetrieb an. Eine Adresse `@onestrand.ch` für E-Mail gibt es noch nicht; bekommt die Domain später eine, kommen ihre Einträge (MX, SPF) in die Zone bei Cloudflare.

## Wenn etwas nicht klappt

- **Build rot:** im Projekt unter **Deployments** das Log öffnen und den Schluss an Claude schicken.
- **Domain wird nicht angeboten:** Die Zone `onestrand.ch` ist bei Cloudflare noch nicht «Active» (Schritt 5) oder liegt in einem anderen Konto.
- **onestrand.ch zeigt nach dem Umzug nichts:** In Cloudflare unter DNS fehlen die Einträge auf GitHub (Schritt 3); nachtragen, auf DNS only.
- **Kosten:** Workers im Gratis-Plan; ein Build pro Push auf `main` liegt weit unter der Grenze. Was Geld kostet, fragt Claude vorher.

## Onestrand CRM (crm.onestrand.ch, Vorschlag)

Die zweite Ausgabe ([S-31](entscheide.md)) liegt im selben Repo und bekommt ein eigenes Cloudflare-Projekt, weil die Adresse den Speicher im Browser bestimmt. Name und Adresse sind Vorschläge und warten auf Albans Bestätigung (S-31, Punkt 5); danach werden sie nie umbenannt.

1. Cloudflare → **Workers & Pages** → **Create** → **Import a repository** → `BanioX/business-suite`.
2. Projektname **`onestrand-crm`**.
3. **Deploy command:** `npx wrangler deploy --config editions/crm/wrangler.jsonc`. Build-Befehl und Pfad leer lassen: Der Bau steht in [`editions/crm/wrangler.jsonc`](../editions/crm/wrangler.jsonc).
4. Production branch `main`, speichern. Nach dem ersten Bau läuft die App unter `onestrand-crm.<konto>.workers.dev`; mit `?demo` zeigt sie einen Beispielbetrieb.
5. Sobald `onestrand.ch` bei Cloudflare aktiv ist (Abschnitt oben): im Projekt **Domains** → **Add Domain** → `crm.onestrand.ch`.

