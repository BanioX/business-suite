# Die Ausgabe «Vor Ort» veröffentlichen (bs.onestrand.ch)

**Albans Vorgabe, 29.11.2026, wörtlich:** «pushe es auf bs.onestrand.ch». Die erste Ausgabe `editions/field` («Vor Ort») läuft unter **bs.onestrand.ch**, gebaut aus `main`. Ausgeliefert werden nur die gebauten Dateien; alle Daten bleiben im Browser des Geräts (CLAUDE.md, harte Regeln). Die Seite steht auf `noindex`.

**Namen bleiben:** Der Projektname `field` und die Adresse `bs.onestrand.ch` werden nie umbenannt. Eine neue Adresse ist für den Browser eine andere App mit leerem Speicher; die Daten blieben an der alten Adresse liegen.

## Einmal einrichten (ca. 10 Minuten, geht am Handy)

1. **dash.cloudflare.com** öffnen, im Konto anmelden, in dem auch `onestrand.ch` liegt.
2. **Workers & Pages** → **Erstellen** → **Repository importieren** → GitHub verbinden und bei «Only select repositories» zusätzlich `BanioX/business-suite` wählen.
3. Repo **business-suite** auswählen und so ausfüllen:

   | Feld | Wert |
   | --- | --- |
   | Projektname | `field` (genau so) |
   | Build-Befehl | `pnpm --filter @onestrand-edition/field build` |
   | Deploy-Befehl | `npx wrangler deploy --config editions/field/wrangler.jsonc` |
   | Vorschau-Befehl | `npx wrangler versions upload --config editions/field/wrangler.jsonc` |
   | Pfad | leer lassen |
   | Variablen, Secrets | keine (Node-Version kommt aus `.nvmrc`) |

4. **Deploy** tippen. Nach ein bis zwei Minuten läuft die App unter `https://field.<konto>.workers.dev`.
5. Im Projekt **Settings → Build → Branch control**: **Production branch** auf `main`.
6. Im Projekt **Settings → Domains & Routes → Add → Custom domain**: `bs.onestrand.ch` eintragen und bestätigen. Cloudflare legt den DNS-Eintrag selbst an, weil `onestrand.ch` im selben Konto liegt.

Danach baut jeder Merge auf `main` die App neu, und `bs.onestrand.ch` zeigt den neuen Stand. Mit `?demo` am Ende der Adresse legt die App auf einem leeren Gerät einen Beispielbetrieb an.

## Wenn etwas nicht klappt

- **Build rot:** im Projekt unter **Deployments** das Log öffnen und den Schluss an Claude schicken.
- **Domain wird nicht angeboten:** `onestrand.ch` liegt in einem anderen Cloudflare-Konto oder nicht bei Cloudflare; dann bei der Domain einen CNAME `bs` auf `field.<konto>.workers.dev` setzen.
- **Kosten:** Workers & Pages im Gratis-Plan; ein Build pro Merge liegt weit unter der Grenze. Was Geld kostet, fragt Claude vorher.
