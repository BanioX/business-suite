# @onestrand/cli (P-16)

Die Kommandozeile für Sicherungsdateien: prüfen, abfragen, ausgeben. Ein Node-Paket (Schicht «Node» in `eslint.config.js`): Dateien und Standardströme ja, Netz und fremde Programme nein. Baut auf `@onestrand/core`, `contract`, `storage`, `business`, `manifest` und `client`. Sie arbeitet auf einer Sicherungsdatei, die die Person selbst geladen hat, und kennt eine Ausgabe nur über das, was diese übergibt.

```ts
import { runCli, nodeIo } from '@onestrand/cli';
const code = await runCli(process.argv.slice(2), nodeIo(), { edition: composeEdition(edition) });
```

## Befehle

| Befehl | Wirkung |
| --- | --- |
| `onestrand backup check <datei>` | liest die Datei, öffnet den Umschlag mit dem Passwort aus der Standardeingabe, lässt das Kit der Ausgabe prüfen und zeigt Betrieb, Format, Version, Zeilen je Tabelle und Befunde |
| `onestrand backup query <datei> [<abfrage>] [--input <json>] [--as <person>]` | holt die Sicherung in einen Speicher im Arbeitsspeicher und beantwortet **eine Abfrage** über den Client, mit dem Recht der Person (Vorgabe: die erste aktive Inhaber:in); ohne Namen die Liste der Abfragen |
| `onestrand backup export <datei> --csv\|--json [--table <name>] [--out <ordner>]` | CSV je Tabelle oder JSON; ohne `--out` auf die Standardausgabe (CSV nur mit `--table`) |
| `onestrand --help` | die Hilfe; sie nennt auch `pnpm industry:new`, `pnpm check:industry` und `pnpm check`, die Bau-Befehle, die `pnpm`-Skripte bleiben |

Exit-Code: 0 in Ordnung, 1 etwas gefunden (die Sicherung liesse sich nicht zurückholen, falsches Passwort, Abfrage scheitert), 2 konnte nicht starten (falsche Eingabe, Datei nicht lesbar, ein Befehl statt einer Abfrage, kein Passwort).

## Exporte

| Bereich | Exporte |
| --- | --- |
| Ablauf | `runCli(argv, io, { edition, envelopeFormat? })`, `EXIT` |
| Port | `CliIo` (Dateien, Ordner, Passwortzeile, zwei Ausgaben), `nodeIo(stdin?)` |
| Hilfen | `toCsv`, `CLI_MESSAGES`, `say` |

## Regeln, die du kennen musst

1. **Die Datei bleibt, wie sie ist.** Die Kommandozeile öffnet sie nur zum Lesen. Eine Ausgabe, deren Pfad die gelesene Datei wäre, wird vor dem ersten Schreiben abgewiesen (Exit 2). Ein Test prüft die Datei Byte für Byte nach jedem Befehl.
2. **Nur Abfragen.** Ein Befehl wird abgewiesen, bevor die Datei gelesen wird (Exit 2); dazu lässt der Transport, den der Client bekommt, nur `kind: 'query'` durch. Die Abfrage läuft auf einer Kopie im Arbeitsspeicher.
3. **Das Passwort kommt nur aus der Standardeingabe** (eine Zeile). Jede Option, die ein Passwort trägt (`--password`, `--passwort`, `--pw`, `--key`, `--secret`), ist ein Fehler; Umgebungsvariablen und `process.argv` liest das Paket nicht (ein Test prüft den Quelltext).
4. **Kein Netz:** keine Module `http`, `https`, `net`, `dns`, `tls`, `dgram`, `child_process`, kein `fetch` (Lint-Schicht und Test des Quelltexts).
5. **Die Ausgabe muss das Kit stellen:** Format, Version und Tabellen kommen aus der zusammengesetzten Ausgabe; eine Sicherung einer anderen Ausgabe oder neueren Version wird abgewiesen (Exit 1).
6. **Heikle Tabellen:** Der Export schreibt, was die Person selbst gesichert hat, und nennt auf der Fehlerausgabe, welche Tabellen heikel sind.
7. **Texte** stehen im Katalog `CLI_MESSAGES` (de-CH, «du»).

Schulden: TD-175 bis TD-181.
